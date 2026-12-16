// Package httpapi: REST API, WebSocket và callback xác thực cho MediaMTX.
package httpapi

import (
	"context"
	"crypto/hmac"
	"crypto/sha1"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"sosapp/internal/auth"
	"sosapp/internal/config"
	"sosapp/internal/hub"
	"sosapp/internal/service"
	"sosapp/internal/store"

	"github.com/coder/websocket"
	"github.com/lib/pq"
)

type API struct {
	cfg config.Config
	svc *service.Service
}

func New(cfg config.Config, svc *service.Service) *API { return &API{cfg: cfg, svc: svc} }

type ctxKey struct{}

// ---------- tiện ích ----------

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, err error) {
	var ae *service.AppError
	if errors.As(err, &ae) {
		if ae.RetryAfter > 0 {
			w.Header().Set("Retry-After", strconv.Itoa(int(ae.RetryAfter.Seconds())+1))
		}
		writeJSON(w, ae.Code, map[string]string{"error": ae.Msg})
		return
	}
	var pe *pq.Error
	if errors.As(err, &pe) && pe.Code == "23505" {
		writeJSON(w, 409, map[string]string{"error": "Dữ liệu đã tồn tại"})
		return
	}
	if errors.Is(err, store.ErrNotFound) {
		writeJSON(w, 404, map[string]string{"error": "Không tìm thấy"})
		return
	}
	log.Printf("lỗi nội bộ: %v", err)
	writeJSON(w, 500, map[string]string{"error": "Lỗi hệ thống"})
}

func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(v); err != nil {
		writeJSON(w, 400, map[string]string{"error": "Dữ liệu gửi lên không hợp lệ"})
		return false
	}
	return true
}

func pathID(r *http.Request, name string) int64 {
	id, _ := strconv.ParseInt(r.PathValue(name), 10, 64)
	return id
}

func (a *API) clientIP(r *http.Request) string {
	if a.cfg.TrustProxy {
		if xf := r.Header.Get("X-Forwarded-For"); xf != "" {
			return strings.TrimSpace(strings.Split(xf, ",")[0])
		}
	}
	h, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return h
}

// ---------- middleware ----------

func (a *API) bearer(r *http.Request) string {
	h := r.Header.Get("Authorization")
	if strings.HasPrefix(h, "Bearer ") {
		return strings.TrimPrefix(h, "Bearer ")
	}
	return ""
}

func (a *API) require(roles ...string) func(http.HandlerFunc) http.HandlerFunc {
	return func(next http.HandlerFunc) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			c, err := a.svc.Signer.ParseUser(a.bearer(r))
			if err != nil {
				writeJSON(w, 401, map[string]string{"error": "Chưa đăng nhập hoặc phiên hết hạn"})
				return
			}
			ok := len(roles) == 0
			for _, ro := range roles {
				if c.Role == ro {
					ok = true
				}
			}
			if !ok {
				writeJSON(w, 403, map[string]string{"error": "Không đủ quyền"})
				return
			}
			next(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, c)))
		}
	}
}

func actor(r *http.Request) service.Actor {
	c := r.Context().Value(ctxKey{}).(*auth.UserClaims)
	return service.Actor{ID: c.UID, Name: c.Name, Role: c.Role, TeamID: c.TeamID}
}

func secure(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		w.Header().Set("Permissions-Policy", "geolocation=(self), camera=(self), microphone=(self)")
		defer func() {
			if rec := recover(); rec != nil {
				log.Printf("panic: %v", rec)
				writeJSON(w, 500, map[string]string{"error": "Lỗi hệ thống"})
			}
		}()
		next.ServeHTTP(w, r)
	})
}

// ---------- router ----------

func (a *API) Router() http.Handler {
	m := http.NewServeMux()
	staff := a.require("dispatcher", "admin")
	admin := a.require("admin")
	team := a.require("team")
	anyUser := a.require()

	m.HandleFunc("GET /api/v1/health", func(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]string{"status": "ok"}) })
	m.HandleFunc("GET /api/v1/config", a.config)

	// công khai (người báo tin ẩn danh)
	m.HandleFunc("POST /api/v1/incidents", a.createIncident)
	m.HandleFunc("GET /api/v1/track/{code}", a.track)
	m.HandleFunc("POST /api/v1/track/{code}/location", a.reporterLocation)

	// xác thực
	m.HandleFunc("POST /api/v1/auth/login", a.login)
	m.HandleFunc("GET /api/v1/auth/me", anyUser(a.me))

	// trực ban + quản trị
	m.HandleFunc("GET /api/v1/incidents", staff(a.listIncidents))
	m.HandleFunc("GET /api/v1/incidents/{id}", staff(a.getIncident))
	m.HandleFunc("POST /api/v1/incidents/{id}/verify", staff(a.verify))
	m.HandleFunc("POST /api/v1/incidents/{id}/false-alarm", staff(a.falseAlarm))
	m.HandleFunc("POST /api/v1/incidents/{id}/dispatch", staff(a.dispatch))
	m.HandleFunc("POST /api/v1/incidents/{id}/close", staff(a.closeIncident))
	m.HandleFunc("GET /api/v1/incidents/{id}/nearby-teams", staff(a.nearby))
	m.HandleFunc("POST /api/v1/incidents/{id}/stream-token", staff(a.streamToken))
	m.HandleFunc("GET /api/v1/incidents/{id}/logs", staff(a.incidentLogs))
	m.HandleFunc("GET /api/v1/logs", staff(a.allLogs))
	m.HandleFunc("GET /api/v1/teams", staff(a.listTeams))
	m.HandleFunc("GET /api/v1/incident-types", anyUser(a.listTypes))

	// đội xử lý hiện trường
	m.HandleFunc("GET /api/v1/my/assignments", team(a.myAssignments))
	m.HandleFunc("POST /api/v1/assignments/{id}/status", team(a.assignmentStatus))
	m.HandleFunc("POST /api/v1/my/location", team(a.myLocation))

	// quản trị viên
	m.HandleFunc("GET /api/v1/users", admin(a.listUsers))
	m.HandleFunc("POST /api/v1/users", admin(a.createUser))
	m.HandleFunc("PUT /api/v1/users/{id}", admin(a.updateUser))
	m.HandleFunc("POST /api/v1/teams", admin(a.createTeam))
	m.HandleFunc("PUT /api/v1/teams/{id}", admin(a.updateTeam))
	m.HandleFunc("POST /api/v1/incident-types", admin(a.createType))
	m.HandleFunc("PUT /api/v1/incident-types/{id}", admin(a.updateType))

	m.HandleFunc("GET /ws", a.ws)

	// chỉ mạng nội bộ: MediaMTX gọi để xác thực
	m.HandleFunc("POST /internal/media/auth", a.mediaAuth)

	if a.cfg.StaticDir != "" {
		m.Handle("/", spa(a.cfg.StaticDir))
	}
	return secure(m)
}

func spa(dir string) http.Handler {
	fs := http.FileServer(http.Dir(dir))
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := filepath.Join(dir, filepath.Clean("/"+r.URL.Path))
		if st, err := os.Stat(p); err != nil || st.IsDir() {
			http.ServeFile(w, r, filepath.Join(dir, "index.html"))
			return
		}
		fs.ServeHTTP(w, r)
	})
}

// ---------- cấu hình cho client ----------

func (a *API) config(w http.ResponseWriter, r *http.Request) {
	ice := []map[string]any{}
	if len(a.cfg.StunURLs) > 0 {
		ice = append(ice, map[string]any{"urls": a.cfg.StunURLs})
	}
	if len(a.cfg.TurnURLs) > 0 && a.cfg.TurnSecret != "" {
		user := strconv.FormatInt(time.Now().Add(time.Hour).Unix(), 10)
		mac := hmac.New(sha1.New, []byte(a.cfg.TurnSecret))
		mac.Write([]byte(user))
		ice = append(ice, map[string]any{"urls": a.cfg.TurnURLs, "username": user, "credential": base64.StdEncoding.EncodeToString(mac.Sum(nil))})
	}
	writeJSON(w, 200, map[string]any{
		"mediaBase":        a.cfg.MediaBasePath,
		"iceServers":       ice,
		"goongMapTilesKey": a.cfg.GoongMapTilesKey,
		"heartbeatSec":     int(a.cfg.HeartbeatTimeout.Seconds()),
	})
}

// ---------- người báo tin ----------

func (a *API) createIncident(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Lat         float64 `json:"lat"`
		Lng         float64 `json:"lng"`
		Accuracy    float64 `json:"accuracy"`
		Name        string  `json:"name"`
		Phone       string  `json:"phone"`
		Description string  `json:"description"`
	}
	if !decode(w, r, &in) {
		return
	}
	dev := r.Header.Get("X-Device-Id")
	if len(dev) > 64 {
		dev = dev[:64]
	}
	res, err := a.svc.CreateIncident(r.Context(), service.CreateInput{Lat: in.Lat, Lng: in.Lng, Accuracy: in.Accuracy,
		Name: in.Name, Phone: in.Phone, Desc: in.Description, IP: a.clientIP(r), DeviceID: dev})
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 201, res)
}

func (a *API) track(w http.ResponseWriter, r *http.Request) {
	v, err := a.svc.Track(r.Context(), r.PathValue("code"))
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, v)
}

func (a *API) reporterLocation(w http.ResponseWriter, r *http.Request) {
	var in struct{ Lat, Lng, Accuracy float64 }
	if !decode(w, r, &in) {
		return
	}
	if err := a.svc.ReporterMoved(r.Context(), r.PathValue("code"), a.bearer(r), in.Lat, in.Lng, in.Accuracy); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

// ---------- xác thực ----------

func (a *API) login(w http.ResponseWriter, r *http.Request) {
	var in struct{ Username, Password string }
	if !decode(w, r, &in) {
		return
	}
	tok, u, err := a.svc.Login(r.Context(), a.clientIP(r), in.Username, in.Password)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, map[string]any{"token": tok, "user": u})
}

func (a *API) me(w http.ResponseWriter, r *http.Request) {
	u, err := a.svc.St.UserByID(r.Context(), a.svc.St.DB, actor(r).ID)
	if err != nil || !u.Active {
		writeJSON(w, 401, map[string]string{"error": "Tài khoản không còn hiệu lực"})
		return
	}
	writeJSON(w, 200, u)
}

// ---------- trực ban ----------

func (a *API) listIncidents(w http.ResponseWriter, r *http.Request) {
	list, err := a.svc.St.ListIncidents(r.Context(), r.URL.Query().Get("status"), 300)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, list)
}

func (a *API) getIncident(w http.ResponseWriter, r *http.Request) {
	inc, err := a.svc.GetIncident(r.Context(), pathID(r, "id"))
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, inc)
}

func (a *API) verify(w http.ResponseWriter, r *http.Request) {
	var in struct {
		TypeID   *int64 `json:"typeId"`
		Priority int    `json:"priority"`
	}
	if !decode(w, r, &in) {
		return
	}
	if err := a.svc.Verify(r.Context(), actor(r), pathID(r, "id"), in.TypeID, in.Priority); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

func (a *API) falseAlarm(w http.ResponseWriter, r *http.Request) {
	var in struct{ Note string }
	decode(w, r, &in)
	if err := a.svc.FalseAlarm(r.Context(), actor(r), pathID(r, "id"), in.Note); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

func (a *API) dispatch(w http.ResponseWriter, r *http.Request) {
	var in struct {
		TeamIDs []int64 `json:"teamIds"`
	}
	if !decode(w, r, &in) {
		return
	}
	if err := a.svc.Dispatch(r.Context(), actor(r), pathID(r, "id"), in.TeamIDs); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

func (a *API) closeIncident(w http.ResponseWriter, r *http.Request) {
	var in struct{ Note string }
	decode(w, r, &in)
	if err := a.svc.Close(r.Context(), actor(r), pathID(r, "id"), in.Note); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

func (a *API) nearby(w http.ResponseWriter, r *http.Request) {
	radius, _ := strconv.ParseFloat(r.URL.Query().Get("radius"), 64)
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	ts, err := a.svc.NearbyTeams(r.Context(), pathID(r, "id"), radius, limit)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, ts)
}

func (a *API) streamToken(w http.ResponseWriter, r *http.Request) {
	tok, path, err := a.svc.StreamToken(r.Context(), pathID(r, "id"))
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, map[string]string{"token": tok, "path": path})
}

func (a *API) incidentLogs(w http.ResponseWriter, r *http.Request) {
	l, err := a.svc.St.ListLogs(r.Context(), pathID(r, "id"), 200)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, l)
}

func (a *API) allLogs(w http.ResponseWriter, r *http.Request) {
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	if limit <= 0 || limit > 500 {
		limit = 200
	}
	l, err := a.svc.St.ListLogs(r.Context(), 0, limit)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, l)
}

func (a *API) listTeams(w http.ResponseWriter, r *http.Request) {
	t, err := a.svc.St.ListTeams(r.Context(), a.svc.St.DB, a.cfg.HeartbeatTimeout)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, t)
}

func (a *API) listTypes(w http.ResponseWriter, r *http.Request) {
	t, err := a.svc.St.ListTypes(r.Context())
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, t)
}

// ---------- đội hiện trường ----------

func (a *API) myAssignments(w http.ResponseWriter, r *http.Request) {
	l, err := a.svc.MyAssignments(r.Context(), actor(r).TeamID)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, l)
}

func (a *API) assignmentStatus(w http.ResponseWriter, r *http.Request) {
	var in struct{ Status, Note string }
	if !decode(w, r, &in) {
		return
	}
	if err := a.svc.UpdateAssignment(r.Context(), actor(r), pathID(r, "id"), in.Status, in.Note); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

func (a *API) myLocation(w http.ResponseWriter, r *http.Request) {
	var in struct{ Lat, Lng float64 }
	if !decode(w, r, &in) {
		return
	}
	if err := a.svc.UpdateTeamLocation(r.Context(), actor(r).TeamID, in.Lat, in.Lng); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

// ---------- quản trị ----------

var userRe = regexp.MustCompile(`^[a-z0-9_.\-]{3,32}$`)

func (a *API) listUsers(w http.ResponseWriter, r *http.Request) {
	u, err := a.svc.St.ListUsers(r.Context())
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 200, u)
}

type userIn struct {
	Username string `json:"username"`
	Password string `json:"password"`
	FullName string `json:"fullName"`
	Role     string `json:"role"`
	TeamID   *int64 `json:"teamId"`
	Active   *bool  `json:"active"`
}

func validRole(role string, team *int64) bool {
	switch role {
	case "admin", "dispatcher":
		return team == nil
	case "team":
		return team != nil
	}
	return false
}

func (a *API) createUser(w http.ResponseWriter, r *http.Request) {
	var in userIn
	if !decode(w, r, &in) {
		return
	}
	if !userRe.MatchString(in.Username) || len(in.Password) < 8 || strings.TrimSpace(in.FullName) == "" || !validRole(in.Role, in.TeamID) {
		writeJSON(w, 400, map[string]string{"error": "Tên đăng nhập 3-32 ký tự thường, mật khẩu tối thiểu 8 ký tự, đội chỉ dành cho vai trò đội"})
		return
	}
	h, err := auth.HashPassword(in.Password)
	if err != nil {
		fail(w, err)
		return
	}
	id, err := a.svc.St.CreateUser(r.Context(), in.Username, h, strings.TrimSpace(in.FullName), in.Role, in.TeamID)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 201, map[string]int64{"id": id})
}

func (a *API) updateUser(w http.ResponseWriter, r *http.Request) {
	var in userIn
	if !decode(w, r, &in) {
		return
	}
	active := true
	if in.Active != nil {
		active = *in.Active
	}
	if strings.TrimSpace(in.FullName) == "" || !validRole(in.Role, in.TeamID) || (in.Password != "" && len(in.Password) < 8) {
		writeJSON(w, 400, map[string]string{"error": "Dữ liệu không hợp lệ"})
		return
	}
	id := pathID(r, "id")
	if id == actor(r).ID && (!active || in.Role != "admin") {
		writeJSON(w, 409, map[string]string{"error": "Không thể tự khóa hoặc hạ quyền tài khoản của chính mình"})
		return
	}
	hash := ""
	if in.Password != "" {
		var err error
		if hash, err = auth.HashPassword(in.Password); err != nil {
			fail(w, err)
			return
		}
	}
	if err := a.svc.St.UpdateUser(r.Context(), id, strings.TrimSpace(in.FullName), in.Role, in.TeamID, active, hash); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

func (a *API) createTeam(w http.ResponseWriter, r *http.Request) {
	var in struct{ Code, Name, Kind string }
	if !decode(w, r, &in) {
		return
	}
	if in.Kind == "" {
		in.Kind = "rescue"
	}
	if strings.TrimSpace(in.Code) == "" || strings.TrimSpace(in.Name) == "" {
		writeJSON(w, 400, map[string]string{"error": "Cần nhập mã và tên đội"})
		return
	}
	id, err := a.svc.St.CreateTeam(r.Context(), strings.TrimSpace(in.Code), strings.TrimSpace(in.Name), in.Kind)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 201, map[string]int64{"id": id})
}

func (a *API) updateTeam(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Name, Kind string
		Active     *bool
	}
	if !decode(w, r, &in) {
		return
	}
	active := true
	if in.Active != nil {
		active = *in.Active
	}
	if strings.TrimSpace(in.Name) == "" {
		writeJSON(w, 400, map[string]string{"error": "Cần nhập tên đội"})
		return
	}
	if err := a.svc.St.UpdateTeam(r.Context(), pathID(r, "id"), strings.TrimSpace(in.Name), in.Kind, active); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

func (a *API) createType(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Code, Name string
		Priority   int
	}
	if !decode(w, r, &in) {
		return
	}
	if in.Priority < 1 || in.Priority > 3 || strings.TrimSpace(in.Code) == "" || strings.TrimSpace(in.Name) == "" {
		writeJSON(w, 400, map[string]string{"error": "Dữ liệu không hợp lệ (ưu tiên 1-3)"})
		return
	}
	id, err := a.svc.St.CreateType(r.Context(), strings.TrimSpace(in.Code), strings.TrimSpace(in.Name), in.Priority)
	if err != nil {
		fail(w, err)
		return
	}
	writeJSON(w, 201, map[string]int64{"id": id})
}

func (a *API) updateType(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Name     string
		Priority int
		Active   *bool
	}
	if !decode(w, r, &in) {
		return
	}
	active := true
	if in.Active != nil {
		active = *in.Active
	}
	if in.Priority < 1 || in.Priority > 3 || strings.TrimSpace(in.Name) == "" {
		writeJSON(w, 400, map[string]string{"error": "Dữ liệu không hợp lệ"})
		return
	}
	if err := a.svc.St.UpdateType(r.Context(), pathID(r, "id"), strings.TrimSpace(in.Name), in.Priority, active); err != nil {
		fail(w, err)
		return
	}
	w.WriteHeader(204)
}

// ---------- callback xác thực của MediaMTX ----------

// MediaMTX gọi POST tới đây cho mỗi yêu cầu WHIP/WHEP. Trả 200 nếu token hợp lệ cho đúng đường dẫn và hành động.
func (a *API) mediaAuth(w http.ResponseWriter, r *http.Request) {
	var in struct {
		User     string `json:"user"`
		Password string `json:"password"`
		Token    string `json:"token"`
		Action   string `json:"action"`
		Path     string `json:"path"`
		Query    string `json:"query"`
	}
	if !decode(w, r, &in) {
		return
	}
	cands := []string{in.Token, in.Password}
	for _, kv := range strings.Split(in.Query, "&") {
		if strings.HasPrefix(kv, "token=") {
			cands = append(cands, strings.TrimPrefix(kv, "token="))
		}
	}
	for _, t := range cands {
		if t == "" {
			continue
		}
		mc, err := a.svc.Signer.ParseMedia(t)
		if err != nil {
			continue
		}
		if mc.Act == in.Action && in.Path == service.MediaPath(mc.Inc) && (in.Action == "publish" || in.Action == "read") {
			w.WriteHeader(200)
			return
		}
	}
	w.WriteHeader(401)
}

// ---------- WebSocket ----------

type wsMsg struct {
	Type string          `json:"type"`
	Data json.RawMessage `json:"data"`
}

func (a *API) ws(w http.ResponseWriter, r *http.Request) {
	claims, err := a.svc.Signer.ParseUser(r.URL.Query().Get("token"))
	if err != nil {
		http.Error(w, "unauthorized", 401)
		return
	}
	conn, err := websocket.Accept(w, r, &websocket.AcceptOptions{OriginPatterns: a.cfg.WSOrigins})
	if err != nil {
		return
	}
	defer conn.CloseNow()
	ctx, cancel := context.WithCancel(r.Context())
	defer cancel()

	cl := &hub.Client{Send: make(chan []byte, 64), Role: claims.Role, TeamID: claims.TeamID, UserID: claims.UID}
	a.svc.Hub.Add(cl)
	defer a.svc.Hub.Remove(cl)

	go func() { // ghi + ping định kỳ
		tk := time.NewTicker(20 * time.Second)
		defer tk.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case msg, ok := <-cl.Send:
				if !ok {
					return
				}
				wc, c := context.WithTimeout(ctx, 10*time.Second)
				err := conn.Write(wc, websocket.MessageText, msg)
				c()
				if err != nil {
					cancel()
					return
				}
			case <-tk.C:
				pc, c := context.WithTimeout(ctx, 10*time.Second)
				err := conn.Ping(pc)
				c()
				if err != nil {
					cancel()
					return
				}
			}
		}
	}()

	conn.SetReadLimit(4096)
	for {
		_, data, err := conn.Read(ctx)
		if err != nil {
			return
		}
		var m wsMsg
		if json.Unmarshal(data, &m) != nil {
			continue
		}
		switch m.Type {
		case "team.location":
			if claims.Role != "team" {
				continue
			}
			var p struct{ Lat, Lng float64 }
			if json.Unmarshal(m.Data, &p) == nil {
				if err := a.svc.UpdateTeamLocation(ctx, claims.TeamID, p.Lat, p.Lng); err != nil {
					log.Printf("ws vị trí đội %d: %v", claims.TeamID, err)
				}
			}
		case "ping":
			b, _ := json.Marshal(hub.Event{Type: "pong", Data: time.Now().Unix()})
			select {
			case cl.Send <- b:
			default:
			}
		}
	}
}

var _ = fmt.Sprintf
