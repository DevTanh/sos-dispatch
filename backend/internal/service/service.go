// Package service: nghiệp vụ tiếp nhận, xác minh, điều động và xử lý sự cố.
package service

import (
	"context"
	"crypto/rand"
	"encoding/base32"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"sync"
	"time"

	"sosapp/internal/auth"
	"sosapp/internal/config"
	"sosapp/internal/hub"
	"sosapp/internal/limiter"
	"sosapp/internal/model"
	"sosapp/internal/store"
)

// AppError là lỗi nghiệp vụ có mã HTTP tương ứng.
type AppError struct {
	Code       int
	Msg        string
	RetryAfter time.Duration
}

func (e *AppError) Error() string { return e.Msg }

func bad(m string) error      { return &AppError{Code: 400, Msg: m} }
func forbidden(m string) error { return &AppError{Code: 403, Msg: m} }
func notFound(m string) error  { return &AppError{Code: 404, Msg: m} }
func conflict(m string) error  { return &AppError{Code: 409, Msg: m} }

type Actor struct {
	ID     int64
	Name   string
	Role   string
	TeamID int64
}

type Service struct {
	cfg     config.Config
	St      *store.Store
	Hub     *hub.Hub
	Signer  *auth.Signer
	ipLim   *limiter.Limiter
	devLim  *limiter.Limiter
	loginLm *limiter.Limiter

	mu        sync.Mutex
	online    map[int64]bool
	lastMoved map[int64]time.Time
}

func New(cfg config.Config, st *store.Store, h *hub.Hub, sg *auth.Signer) *Service {
	return &Service{cfg: cfg, St: st, Hub: h, Signer: sg,
		ipLim:     limiter.New(cfg.SOSLimit, cfg.SOSWindow),
		devLim:    limiter.New(cfg.SOSLimit, cfg.SOSWindow),
		loginLm:   limiter.New(10, time.Minute),
		online:    map[int64]bool{},
		lastMoved: map[int64]time.Time{},
	}
}

var phoneRe = regexp.MustCompile(`^[0-9+ .\-]{0,20}$`)

func genCode() string {
	b := make([]byte, 5)
	_, _ = rand.Read(b)
	return "SOS-" + base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(b)
}

func validCoord(lat, lng float64) bool {
	return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

// ---------- đăng nhập ----------

func (s *Service) Login(ctx context.Context, ip, username, password string) (string, *model.User, error) {
	if ok, wait := s.loginLm.Check(ip); !ok {
		return "", nil, &AppError{Code: 429, Msg: "Đăng nhập sai quá nhiều lần, thử lại sau", RetryAfter: wait}
	}
	u, hash, err := s.St.UserByUsername(ctx, s.St.DB, strings.TrimSpace(username))
	if err != nil || !u.Active || !auth.CheckPassword(password, hash) {
		s.loginLm.Record(ip)
		return "", nil, &AppError{Code: 401, Msg: "Sai tên đăng nhập hoặc mật khẩu"}
	}
	var tid int64
	if u.TeamID != nil {
		tid = *u.TeamID
	}
	tok, err := s.Signer.NewUserToken(u.ID, u.Role, tid, u.FullName, 12*time.Hour)
	return tok, u, err
}

// ---------- người báo tin ----------

type CreateInput struct {
	Lat, Lng, Accuracy float64
	Name, Phone, Desc  string
	IP, DeviceID       string
}

type CreateResult struct {
	ID           int64  `json:"id"`
	Code         string `json:"code"`
	PublishToken string `json:"publishToken"`
	MediaPath    string `json:"mediaPath"`
	Duplicate    bool   `json:"duplicate"`
}

func (s *Service) CreateIncident(ctx context.Context, in CreateInput) (*CreateResult, error) {
	if !validCoord(in.Lat, in.Lng) {
		return nil, bad("Tọa độ không hợp lệ")
	}
	in.Name = strings.TrimSpace(in.Name)
	in.Phone = strings.TrimSpace(in.Phone)
	in.Desc = strings.TrimSpace(in.Desc)
	if len([]rune(in.Name)) > 80 || len([]rune(in.Desc)) > 500 || !phoneRe.MatchString(in.Phone) {
		return nil, bad("Thông tin nhập không hợp lệ")
	}
	if in.Accuracy < 0 || in.Accuracy > 100000 {
		in.Accuracy = 0
	}
	// Giới hạn tần suất theo IP và theo thiết bị (FR03)
	if ok, wait := s.ipLim.Check(in.IP); !ok {
		return nil, &AppError{Code: 429, Msg: "Bạn đã gửi quá nhiều tín hiệu, vui lòng thử lại sau", RetryAfter: wait}
	}
	if ok, wait := s.devLim.Check(in.DeviceID); !ok {
		return nil, &AppError{Code: 429, Msg: "Thiết bị này đã gửi quá nhiều tín hiệu, vui lòng thử lại sau", RetryAfter: wait}
	}
	s.ipLim.Record(in.IP)
	s.devLim.Record(in.DeviceID)

	code := genCode()
	var id int64
	var dup *int64
	err := s.St.Tx(ctx, func(q store.Q) error {
		var err error
		// Quy tắc nghiệp vụ: tin báo trong bán kính 50 m, 15 phút gần nhất, so với sự cố còn mở => nghi trùng lặp
		dup, err = s.St.FindOpenNearby(ctx, q, in.Lat, in.Lng, 50, 15*time.Minute)
		if err != nil {
			return err
		}
		id, err = s.St.CreateIncident(ctx, q, store.NewIncident{Code: code, Name: in.Name, Phone: in.Phone, Description: in.Desc,
			IP: in.IP, DeviceID: in.DeviceID, Lat: in.Lat, Lng: in.Lng, Accuracy: in.Accuracy, Priority: 2, DuplicateOf: dup})
		if err != nil {
			return err
		}
		note := "Người báo tin gửi SOS ẩn danh"
		if dup != nil {
			note += fmt.Sprintf(" (nghi trùng với sự cố #%d)", *dup)
		}
		return s.St.AddLog(ctx, q, model.Log{IncidentID: id, ActorType: "reporter", ActorName: "Người báo tin", Action: "create", ToStatus: model.IncNew, Note: note})
	})
	if err != nil {
		return nil, err
	}
	inc, err := s.St.GetIncident(ctx, s.St.DB, id, false)
	if err == nil {
		s.Hub.ToStaff(hub.Event{Type: "incident.new", Data: inc})
	}
	tok, err := s.Signer.NewMediaToken(id, "publish", 3*time.Hour)
	if err != nil {
		return nil, err
	}
	return &CreateResult{ID: id, Code: code, PublishToken: tok, MediaPath: MediaPath(id), Duplicate: dup != nil}, nil
}

func MediaPath(id int64) string { return fmt.Sprintf("sos-%d", id) }

type TrackAssignment struct {
	TeamName string `json:"teamName"`
	Status   string `json:"status"`
}

type TrackView struct {
	Code        string            `json:"code"`
	Status      string            `json:"status"`
	CreatedAt   time.Time         `json:"createdAt"`
	Assignments []TrackAssignment `json:"assignments"`
}

// Track: người báo tin xem trạng thái xử lý qua mã sự cố (không lộ vị trí, số điện thoại).
func (s *Service) Track(ctx context.Context, code string) (*TrackView, error) {
	inc, err := s.St.GetIncidentByCode(ctx, code)
	if err != nil {
		return nil, notFound("Không tìm thấy sự cố")
	}
	asg, err := s.St.AssignmentsOfIncident(ctx, s.St.DB, inc.ID)
	if err != nil {
		return nil, err
	}
	v := &TrackView{Code: inc.Code, Status: inc.Status, CreatedAt: inc.CreatedAt, Assignments: []TrackAssignment{}}
	for _, a := range asg {
		if a.Status != model.AsgRejected {
			v.Assignments = append(v.Assignments, TrackAssignment{a.TeamName, a.Status})
		}
	}
	return v, nil
}

func (s *Service) ReporterMoved(ctx context.Context, code, token string, lat, lng, acc float64) error {
	mc, err := s.Signer.ParseMedia(token)
	if err != nil || mc.Act != "publish" {
		return &AppError{Code: 401, Msg: "Token không hợp lệ"}
	}
	inc, err := s.St.GetIncidentByCode(ctx, code)
	if err != nil || inc.ID != mc.Inc {
		return &AppError{Code: 401, Msg: "Token không hợp lệ"}
	}
	if !validCoord(lat, lng) {
		return bad("Tọa độ không hợp lệ")
	}
	s.mu.Lock()
	if t, ok := s.lastMoved[inc.ID]; ok && time.Since(t) < 2*time.Second {
		s.mu.Unlock()
		return nil
	}
	s.lastMoved[inc.ID] = time.Now()
	s.mu.Unlock()
	if err := s.St.SetIncidentLocation(ctx, inc.ID, lat, lng, acc); err != nil {
		return err
	}
	s.Hub.ToStaff(hub.Event{Type: "incident.moved", Data: map[string]any{"id": inc.ID, "lat": lat, "lng": lng, "accuracyM": acc}})
	return nil
}

// ---------- cán bộ trực ban ----------

func (s *Service) log(ctx context.Context, q store.Q, incID int64, a Actor, action, from, to, note string) error {
	t, name := "user", a.Name
	if a.ID == 0 {
		t, name = "system", "Hệ thống"
	}
	return s.St.AddLog(ctx, q, model.Log{IncidentID: incID, ActorType: t, ActorName: name, Action: action, FromStatus: from, ToStatus: to, Note: note})
}

func (s *Service) pushIncident(ctx context.Context, id int64) {
	inc, err := s.St.GetIncident(ctx, s.St.DB, id, false)
	if err != nil {
		return
	}
	inc.Assignments, _ = s.St.AssignmentsOfIncident(ctx, s.St.DB, id)
	s.Hub.ToStaff(hub.Event{Type: "incident.updated", Data: inc})
}

func (s *Service) pushTeam(ctx context.Context, id int64) {
	t, err := s.St.GetTeam(ctx, s.St.DB, id, s.cfg.HeartbeatTimeout, false)
	if err == nil {
		s.Hub.ToStaff(hub.Event{Type: "team.status", Data: t})
	}
}

func (s *Service) GetIncident(ctx context.Context, id int64) (*model.Incident, error) {
	inc, err := s.St.GetIncident(ctx, s.St.DB, id, false)
	if err != nil {
		return nil, notFound("Không tìm thấy sự cố")
	}
	inc.Assignments, err = s.St.AssignmentsOfIncident(ctx, s.St.DB, id)
	return inc, err
}

func (s *Service) Verify(ctx context.Context, a Actor, id int64, typeID *int64, prio int) error {
	if prio != 0 && (prio < 1 || prio > 3) {
		return bad("Mức ưu tiên phải từ 1 đến 3")
	}
	err := s.St.Tx(ctx, func(q store.Q) error {
		inc, err := s.St.GetIncident(ctx, q, id, true)
		if err != nil {
			return notFound("Không tìm thấy sự cố")
		}
		if inc.Status != model.IncNew {
			return conflict("Chỉ xác minh được sự cố ở trạng thái Mới")
		}
		if prio == 0 {
			prio = inc.Priority
			if typeID != nil {
				for _, t := range mustTypes(ctx, s) {
					if t.ID == *typeID {
						prio = t.DefaultPriority
					}
				}
			}
		}
		if err := s.St.Classify(ctx, q, id, typeID, prio); err != nil {
			return err
		}
		if err := s.St.SetIncidentStatus(ctx, q, id, model.IncVerified); err != nil {
			return err
		}
		return s.log(ctx, q, id, a, "verify", inc.Status, model.IncVerified, fmt.Sprintf("Xác minh, ưu tiên mức %d", prio))
	})
	if err == nil {
		s.pushIncident(ctx, id)
	}
	return err
}

func mustTypes(ctx context.Context, s *Service) []model.IncidentType {
	t, _ := s.St.ListTypes(ctx)
	return t
}

func (s *Service) FalseAlarm(ctx context.Context, a Actor, id int64, note string) error {
	err := s.St.Tx(ctx, func(q store.Q) error {
		inc, err := s.St.GetIncident(ctx, q, id, true)
		if err != nil {
			return notFound("Không tìm thấy sự cố")
		}
		if inc.Status != model.IncNew && inc.Status != model.IncVerified {
			return conflict("Chỉ đánh dấu báo sai được khi sự cố chưa điều động")
		}
		if err := s.St.SetIncidentStatus(ctx, q, id, model.IncFalse); err != nil {
			return err
		}
		return s.log(ctx, q, id, a, "false_alarm", inc.Status, model.IncFalse, note)
	})
	if err == nil {
		s.pushIncident(ctx, id)
	}
	return err
}

func (s *Service) Dispatch(ctx context.Context, a Actor, id int64, teamIDs []int64) error {
	if len(teamIDs) == 0 || len(teamIDs) > 5 {
		return bad("Chọn từ 1 đến 5 đội")
	}
	type pushed struct {
		teamID int64
		asgID  int64
	}
	var pushes []pushed
	err := s.St.Tx(ctx, func(q store.Q) error {
		inc, err := s.St.GetIncident(ctx, q, id, true)
		if err != nil {
			return notFound("Không tìm thấy sự cố")
		}
		if inc.Status != model.IncVerified && inc.Status != model.IncDispatched && inc.Status != model.IncInProgress {
			return conflict("Chỉ điều động được sự cố đã xác minh")
		}
		seen := map[int64]bool{}
		for _, tid := range teamIDs {
			if seen[tid] {
				continue
			}
			seen[tid] = true
			t, err := s.St.GetTeam(ctx, q, tid, s.cfg.HeartbeatTimeout, true)
			if err != nil {
				return notFound(fmt.Sprintf("Không tìm thấy đội #%d", tid))
			}
			if !t.Active || t.Status != "available" || !t.Online {
				return conflict(fmt.Sprintf("Đội %s không sẵn sàng (đã bận, ngoại tuyến hoặc bị khóa)", t.Name))
			}
			aid, err := s.St.CreateAssignment(ctx, q, id, tid, a.ID)
			if err != nil {
				return conflict(fmt.Sprintf("Đội %s đã được giao sự cố này", t.Name))
			}
			if err := s.St.SetTeamStatus(ctx, q, tid, "busy"); err != nil {
				return err
			}
			if err := s.log(ctx, q, id, a, "dispatch", inc.Status, inc.Status, "Điều động "+t.Name); err != nil {
				return err
			}
			pushes = append(pushes, pushed{tid, aid})
		}
		if inc.Status == model.IncVerified {
			if err := s.St.SetIncidentStatus(ctx, q, id, model.IncDispatched); err != nil {
				return err
			}
			return s.log(ctx, q, id, a, "status", inc.Status, model.IncDispatched, "Đã điều động đội xử lý")
		}
		return nil
	})
	if err != nil {
		return err
	}
	inc, _ := s.St.GetIncident(ctx, s.St.DB, id, false)
	for _, p := range pushes {
		if asg, err := s.St.GetAssignment(ctx, s.St.DB, p.asgID, false); err == nil {
			asg.Incident = inc
			s.Hub.ToTeam(p.teamID, hub.Event{Type: "assignment.new", Data: asg})
		}
		s.pushTeam(ctx, p.teamID)
	}
	s.pushIncident(ctx, id)
	return nil
}

func (s *Service) Close(ctx context.Context, a Actor, id int64, note string) error {
	err := s.St.Tx(ctx, func(q store.Q) error {
		inc, err := s.St.GetIncident(ctx, q, id, true)
		if err != nil {
			return notFound("Không tìm thấy sự cố")
		}
		if inc.Status != model.IncInProgress {
			return conflict("Chỉ đóng được sự cố đang xử lý")
		}
		asg, err := s.St.AssignmentsOfIncident(ctx, q, id)
		if err != nil {
			return err
		}
		done := 0
		for _, x := range asg {
			switch x.Status {
			case model.AsgCompleted:
				done++
			case model.AsgRejected:
			default:
				return conflict("Còn đội chưa hoàn thành: " + x.TeamName)
			}
		}
		if done == 0 {
			return conflict("Chưa có đội nào hoàn thành")
		}
		if err := s.St.SetIncidentStatus(ctx, q, id, model.IncClosed); err != nil {
			return err
		}
		return s.log(ctx, q, id, a, "close", inc.Status, model.IncClosed, note)
	})
	if err == nil {
		s.pushIncident(ctx, id)
	}
	return err
}

func (s *Service) NearbyTeams(ctx context.Context, id int64, radius float64, limit int) ([]model.Team, error) {
	if radius <= 0 || radius > 50000 {
		radius = 5000
	}
	if limit <= 0 || limit > 20 {
		limit = 5
	}
	return s.St.NearbyTeams(ctx, id, radius, limit, s.cfg.HeartbeatTimeout)
}

// StreamToken: token xem video (WHEP) ngắn hạn cho cán bộ trực ban.
func (s *Service) StreamToken(ctx context.Context, id int64) (string, string, error) {
	inc, err := s.St.GetIncident(ctx, s.St.DB, id, false)
	if err != nil {
		return "", "", notFound("Không tìm thấy sự cố")
	}
	if !model.ActiveIncident(inc.Status) {
		return "", "", conflict("Sự cố đã kết thúc")
	}
	tok, err := s.Signer.NewMediaToken(id, "read", 10*time.Minute)
	return tok, MediaPath(id), err
}

// ---------- đội xử lý hiện trường ----------

func (s *Service) UpdateAssignment(ctx context.Context, a Actor, asgID int64, to, note string) error {
	if len([]rune(note)) > 500 {
		return bad("Ghi chú quá dài")
	}
	var incID int64
	var affectedTeam int64
	err := s.St.Tx(ctx, func(q store.Q) error {
		asg, err := s.St.GetAssignment(ctx, q, asgID, true)
		if err != nil {
			return notFound("Không tìm thấy nhiệm vụ")
		}
		if asg.TeamID != a.TeamID {
			return forbidden("Nhiệm vụ không thuộc đội của bạn")
		}
		if !model.CanAssignment(asg.Status, to) {
			return conflict(fmt.Sprintf("Không thể chuyển từ %q sang %q", asg.Status, to))
		}
		incID, affectedTeam = asg.IncidentID, asg.TeamID
		inc, err := s.St.GetIncident(ctx, q, asg.IncidentID, true)
		if err != nil {
			return err
		}
		if !model.ActiveIncident(inc.Status) {
			return conflict("Sự cố đã kết thúc")
		}
		if err := s.St.SetAssignment(ctx, q, asgID, to, note); err != nil {
			return err
		}
		if err := s.log(ctx, q, incID, a, "assignment:"+to, asg.Status, to, strings.TrimSpace(asg.TeamName+": "+note)); err != nil {
			return err
		}
		sys := Actor{}
		switch to {
		case model.AsgArrived:
			if inc.Status == model.IncDispatched {
				if err := s.St.SetIncidentStatus(ctx, q, incID, model.IncInProgress); err != nil {
					return err
				}
				if err := s.log(ctx, q, incID, sys, "status", inc.Status, model.IncInProgress, "Đội đầu tiên đã đến hiện trường"); err != nil {
					return err
				}
			}
		case model.AsgRejected:
			all, err := s.St.AssignmentsOfIncident(ctx, q, incID)
			if err != nil {
				return err
			}
			left := 0
			for _, x := range all {
				if x.Status != model.AsgRejected {
					left++
				}
			}
			if left == 0 && inc.Status == model.IncDispatched {
				if err := s.St.SetIncidentStatus(ctx, q, incID, model.IncVerified); err != nil {
					return err
				}
				if err := s.log(ctx, q, incID, sys, "status", inc.Status, model.IncVerified, "Tất cả đội từ chối, quay lại Đã xác minh để điều động lại"); err != nil {
					return err
				}
			}
		}
		if to == model.AsgCompleted || to == model.AsgRejected {
			n, err := s.St.ActiveAssignmentCount(ctx, q, a.TeamID)
			if err != nil {
				return err
			}
			if n == 0 {
				return s.St.SetTeamStatus(ctx, q, a.TeamID, "available")
			}
		}
		return nil
	})
	if err != nil {
		return err
	}
	if asg, err := s.St.GetAssignment(ctx, s.St.DB, asgID, false); err == nil {
		s.Hub.ToStaff(hub.Event{Type: "assignment.updated", Data: asg})
	}
	s.pushIncident(ctx, incID)
	s.pushTeam(ctx, affectedTeam)
	return nil
}

func (s *Service) MyAssignments(ctx context.Context, teamID int64) ([]model.Assignment, error) {
	return s.St.AssignmentsOfTeam(ctx, teamID, 50)
}

// UpdateTeamLocation: nhận vị trí (cũng là Heartbeat) của đội.
func (s *Service) UpdateTeamLocation(ctx context.Context, teamID int64, lat, lng float64) error {
	if !validCoord(lat, lng) {
		return bad("Tọa độ không hợp lệ")
	}
	if err := s.St.SetTeamLocation(ctx, s.St.DB, teamID, lat, lng); err != nil {
		return err
	}
	s.mu.Lock()
	was := s.online[teamID]
	s.online[teamID] = true
	s.mu.Unlock()
	if !was {
		s.pushTeam(ctx, teamID)
	} else {
		t, err := s.St.GetTeam(ctx, s.St.DB, teamID, s.cfg.HeartbeatTimeout, false)
		if err == nil {
			s.Hub.ToStaff(hub.Event{Type: "team.moved", Data: t})
		}
	}
	return nil
}

// RunTeamMonitor phát hiện đội mất kết nối (quá HeartbeatTimeout không gửi vị trí).
func (s *Service) RunTeamMonitor(ctx context.Context) {
	tk := time.NewTicker(5 * time.Second)
	defer tk.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-tk.C:
			teams, err := s.St.ListTeams(ctx, s.St.DB, s.cfg.HeartbeatTimeout)
			if err != nil {
				continue
			}
			for i := range teams {
				t := teams[i]
				s.mu.Lock()
				prev, known := s.online[t.ID]
				s.online[t.ID] = t.Online
				s.mu.Unlock()
				if known && prev != t.Online {
					s.Hub.ToStaff(hub.Event{Type: "team.status", Data: t})
				}
			}
		}
	}
}

// ---------- luồng video (do MediaMTX báo qua Control API) ----------

// SyncStreams so khớp danh sách luồng đang phát với CSDL và phát sự kiện stream.ready / stream.ended.
func (s *Service) SyncStreams(ctx context.Context, ready map[int64]bool) {
	prev, err := s.St.StreamActiveIDs(ctx)
	if err != nil {
		return
	}
	was := map[int64]bool{}
	for _, id := range prev {
		was[id] = true
		if !ready[id] {
			_ = s.St.SetStream(ctx, s.St.DB, id, false)
			s.Hub.ToStaff(hub.Event{Type: "stream.ended", Data: map[string]any{"id": id}})
			s.pushIncident(ctx, id)
		}
	}
	for id := range ready {
		if was[id] {
			continue
		}
		if inc, err := s.St.GetIncident(ctx, s.St.DB, id, false); err == nil && model.ActiveIncident(inc.Status) {
			_ = s.St.SetStream(ctx, s.St.DB, id, true)
			s.Hub.ToStaff(hub.Event{Type: "stream.ready", Data: map[string]any{"id": id}})
			s.pushIncident(ctx, id)
		}
	}
}

// ---------- hạt giống dữ liệu demo ----------

func (s *Service) SeedDemo(ctx context.Context) error {
	n, err := s.St.CountUsers(ctx)
	if err != nil || n > 0 {
		return err
	}
	for _, t := range []struct {
		code, name, kind string
		prio             int
	}{{"tnnt", "Tai nạn giao thông", "", 2}, {"chay", "Hỏa hoạn, cháy nổ", "", 3}, {"yte", "Cấp cứu y tế", "", 3}, {"anninh", "Mất an ninh", "", 2}, {"khac", "Khác", "", 1}} {
		if _, err := s.St.CreateType(ctx, t.code, t.name, t.prio); err != nil {
			return err
		}
	}
	teams := []struct{ code, name, kind string }{{"T01", "Đội cứu hộ số 1", "rescue"}, {"T02", "Đội cứu hộ số 2", "rescue"}, {"T03", "Đội y tế số 1", "medical"}}
	var tids []int64
	for _, t := range teams {
		id, err := s.St.CreateTeam(ctx, t.code, t.name, t.kind)
		if err != nil {
			return err
		}
		tids = append(tids, id)
	}
	mk := func(user, pw, name, role string, team *int64) error {
		h, err := auth.HashPassword(pw)
		if err != nil {
			return err
		}
		_, err = s.St.CreateUser(ctx, user, h, name, role, team)
		return err
	}
	if err := mk("admin", "admin123", "Quản trị viên", "admin", nil); err != nil {
		return err
	}
	if err := mk("truc1", "truc123", "Cán bộ trực ban 1", "dispatcher", nil); err != nil {
		return err
	}
	for i, id := range tids {
		id := id
		if err := mk(fmt.Sprintf("doi%d", i+1), "doi123", teams[i].name, "team", &id); err != nil {
			return err
		}
	}
	return nil
}

var ErrNotFound = errors.New("not found")
