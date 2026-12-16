// Package store: truy cập dữ liệu (SQL + PostGIS).
package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"sosapp/internal/model"

	_ "github.com/lib/pq"
)

var ErrNotFound = errors.New("không tìm thấy")

type Q interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

type Store struct{ DB *sql.DB }

func Open(url string) (*Store, error) {
	db, err := sql.Open("postgres", url)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(20)
	db.SetConnMaxLifetime(30 * time.Minute)
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		return nil, err
	}
	return &Store{db}, nil
}

// Tx chạy fn trong một giao dịch; lỗi thì rollback.
func (s *Store) Tx(ctx context.Context, fn func(q Q) error) error {
	tx, err := s.DB.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	if err := fn(tx); err != nil {
		_ = tx.Rollback()
		return err
	}
	return tx.Commit()
}

func one(err error) error {
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

// ---------- người dùng ----------

func (s *Store) UserByUsername(ctx context.Context, q Q, username string) (*model.User, string, error) {
	u := &model.User{}
	var hash string
	err := q.QueryRowContext(ctx, `SELECT u.id,u.username,u.full_name,u.role,u.team_id,COALESCE(t.name,''),u.active,u.password_hash
		FROM users u LEFT JOIN teams t ON t.id=u.team_id WHERE u.username=$1`, username).
		Scan(&u.ID, &u.Username, &u.FullName, &u.Role, &u.TeamID, &u.TeamName, &u.Active, &hash)
	return u, hash, one(err)
}

func (s *Store) UserByID(ctx context.Context, q Q, id int64) (*model.User, error) {
	u := &model.User{}
	err := q.QueryRowContext(ctx, `SELECT u.id,u.username,u.full_name,u.role,u.team_id,COALESCE(t.name,''),u.active
		FROM users u LEFT JOIN teams t ON t.id=u.team_id WHERE u.id=$1`, id).
		Scan(&u.ID, &u.Username, &u.FullName, &u.Role, &u.TeamID, &u.TeamName, &u.Active)
	return u, one(err)
}

func (s *Store) ListUsers(ctx context.Context) ([]model.User, error) {
	rows, err := s.DB.QueryContext(ctx, `SELECT u.id,u.username,u.full_name,u.role,u.team_id,COALESCE(t.name,''),u.active
		FROM users u LEFT JOIN teams t ON t.id=u.team_id ORDER BY u.id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.User{}
	for rows.Next() {
		var u model.User
		if err := rows.Scan(&u.ID, &u.Username, &u.FullName, &u.Role, &u.TeamID, &u.TeamName, &u.Active); err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}

func (s *Store) CreateUser(ctx context.Context, username, hash, fullName, role string, teamID *int64) (int64, error) {
	var id int64
	err := s.DB.QueryRowContext(ctx, `INSERT INTO users(username,password_hash,full_name,role,team_id) VALUES($1,$2,$3,$4,$5) RETURNING id`,
		username, hash, fullName, role, teamID).Scan(&id)
	return id, err
}

func (s *Store) UpdateUser(ctx context.Context, id int64, fullName, role string, teamID *int64, active bool, hash string) error {
	res, err := s.DB.ExecContext(ctx, `UPDATE users SET full_name=$2, role=$3, team_id=$4, active=$5,
		password_hash=CASE WHEN $6='' THEN password_hash ELSE $6 END WHERE id=$1`, id, fullName, role, teamID, active, hash)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) CountUsers(ctx context.Context) (int, error) {
	var n int
	err := s.DB.QueryRowContext(ctx, `SELECT count(*) FROM users`).Scan(&n)
	return n, err
}

// ---------- đội xử lý ----------

const teamCols = `t.id,t.code,t.name,t.kind,t.status,ST_Y(t.location::geometry),ST_X(t.location::geometry),t.last_seen,t.active,
	(t.last_seen IS NOT NULL AND t.last_seen > now() - make_interval(secs => $1))`

func scanTeam(sc interface{ Scan(...any) error }, withDist bool) (model.Team, error) {
	var t model.Team
	var lat, lng, d sql.NullFloat64
	var seen sql.NullTime
	dest := []any{&t.ID, &t.Code, &t.Name, &t.Kind, &t.Status, &lat, &lng, &seen, &t.Active, &t.Online}
	if withDist {
		dest = append(dest, &d)
	}
	if err := sc.Scan(dest...); err != nil {
		return t, err
	}
	if lat.Valid && lng.Valid {
		t.Lat, t.Lng = &lat.Float64, &lng.Float64
	}
	if seen.Valid {
		t.LastSeen = &seen.Time
	}
	if d.Valid {
		t.DistM = &d.Float64
	}
	return t, nil
}

func (s *Store) ListTeams(ctx context.Context, q Q, timeout time.Duration) ([]model.Team, error) {
	rows, err := q.QueryContext(ctx, `SELECT `+teamCols+` FROM teams t ORDER BY t.id`, timeout.Seconds())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.Team{}
	for rows.Next() {
		t, err := scanTeam(rows, false)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (s *Store) GetTeam(ctx context.Context, q Q, id int64, timeout time.Duration, lock bool) (*model.Team, error) {
	sqlq := `SELECT ` + teamCols + ` FROM teams t WHERE t.id=$2`
	if lock {
		sqlq += ` FOR UPDATE OF t`
	}
	t, err := scanTeam(q.QueryRowContext(ctx, sqlq, timeout.Seconds(), id), false)
	if err != nil {
		return nil, one(err)
	}
	return &t, nil
}

func (s *Store) CreateTeam(ctx context.Context, code, name, kind string) (int64, error) {
	var id int64
	err := s.DB.QueryRowContext(ctx, `INSERT INTO teams(code,name,kind) VALUES($1,$2,$3) RETURNING id`, code, name, kind).Scan(&id)
	return id, err
}

func (s *Store) UpdateTeam(ctx context.Context, id int64, name, kind string, active bool) error {
	res, err := s.DB.ExecContext(ctx, `UPDATE teams SET name=$2, kind=$3, active=$4 WHERE id=$1`, id, name, kind, active)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

func (s *Store) SetTeamLocation(ctx context.Context, q Q, id int64, lat, lng float64) error {
	_, err := q.ExecContext(ctx, `UPDATE teams SET location=ST_SetSRID(ST_MakePoint($3,$2),4326)::geography, last_seen=now() WHERE id=$1`, id, lat, lng)
	return err
}

func (s *Store) SetTeamStatus(ctx context.Context, q Q, id int64, status string) error {
	_, err := q.ExecContext(ctx, `UPDATE teams SET status=$2 WHERE id=$1`, id, status)
	return err
}

// NearbyTeams: đội sẵn sàng, đang trực tuyến, trong bán kính r (mét) quanh sự cố, gần nhất trước (KNN).
func (s *Store) NearbyTeams(ctx context.Context, incidentID int64, radius float64, limit int, timeout time.Duration) ([]model.Team, error) {
	rows, err := s.DB.QueryContext(ctx, `SELECT `+teamCols+`, ST_Distance(t.location, i.location)
		FROM teams t, incidents i
		WHERE i.id=$2 AND t.active AND t.status='available' AND t.location IS NOT NULL
		  AND t.last_seen > now() - make_interval(secs => $1)
		  AND ST_DWithin(t.location, i.location, $3)
		  AND NOT EXISTS (SELECT 1 FROM assignments a WHERE a.incident_id=i.id AND a.team_id=t.id)
		ORDER BY t.location <-> i.location
		LIMIT $4`, timeout.Seconds(), incidentID, radius, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.Team{}
	for rows.Next() {
		t, err := scanTeam(rows, true)
		if err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

// ---------- loại sự cố ----------

func (s *Store) ListTypes(ctx context.Context) ([]model.IncidentType, error) {
	rows, err := s.DB.QueryContext(ctx, `SELECT id,code,name,default_priority,active FROM incident_types ORDER BY id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.IncidentType{}
	for rows.Next() {
		var t model.IncidentType
		if err := rows.Scan(&t.ID, &t.Code, &t.Name, &t.DefaultPriority, &t.Active); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (s *Store) CreateType(ctx context.Context, code, name string, prio int) (int64, error) {
	var id int64
	err := s.DB.QueryRowContext(ctx, `INSERT INTO incident_types(code,name,default_priority) VALUES($1,$2,$3) RETURNING id`, code, name, prio).Scan(&id)
	return id, err
}

func (s *Store) UpdateType(ctx context.Context, id int64, name string, prio int, active bool) error {
	res, err := s.DB.ExecContext(ctx, `UPDATE incident_types SET name=$2, default_priority=$3, active=$4 WHERE id=$1`, id, name, prio, active)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

// ---------- sự cố ----------

const incCols = `i.id,i.code,i.type_id,COALESCE(ty.name,''),i.priority,i.status,i.description,i.reporter_name,i.reporter_phone,
	ST_Y(i.location::geometry),ST_X(i.location::geometry),i.accuracy_m,i.duplicate_of,i.stream_active,
	i.created_at,i.updated_at,i.verified_at,i.closed_at`
const incFrom = ` FROM incidents i LEFT JOIN incident_types ty ON ty.id=i.type_id`

func scanIncident(sc interface{ Scan(...any) error }) (model.Incident, error) {
	var i model.Incident
	var ver, clo sql.NullTime
	err := sc.Scan(&i.ID, &i.Code, &i.TypeID, &i.TypeName, &i.Priority, &i.Status, &i.Description, &i.ReporterName, &i.ReporterPhone,
		&i.Lat, &i.Lng, &i.AccuracyM, &i.DuplicateOf, &i.StreamActive, &i.CreatedAt, &i.UpdatedAt, &ver, &clo)
	if ver.Valid {
		i.VerifiedAt = &ver.Time
	}
	if clo.Valid {
		i.ClosedAt = &clo.Time
	}
	return i, err
}

type NewIncident struct {
	Code, Name, Phone, Description, IP, DeviceID string
	Lat, Lng, Accuracy                         float64
	TypeID                                     *int64
	Priority                                   int
	DuplicateOf                                *int64
}

func (s *Store) CreateIncident(ctx context.Context, q Q, n NewIncident) (int64, error) {
	var id int64
	err := q.QueryRowContext(ctx, `INSERT INTO incidents(code,type_id,priority,description,reporter_name,reporter_phone,location,accuracy_m,client_ip,device_id,duplicate_of)
		VALUES($1,$2,$3,$4,$5,$6,ST_SetSRID(ST_MakePoint($8,$7),4326)::geography,$9,$10,$11,$12) RETURNING id`,
		n.Code, n.TypeID, n.Priority, n.Description, n.Name, n.Phone, n.Lat, n.Lng, n.Accuracy, n.IP, n.DeviceID, n.DuplicateOf).Scan(&id)
	return id, err
}

// FindOpenNearby: sự cố còn mở trong bán kính r (m) và cửa sổ thời gian — phát hiện tin báo trùng.
func (s *Store) FindOpenNearby(ctx context.Context, q Q, lat, lng, radius float64, window time.Duration) (*int64, error) {
	var id int64
	err := q.QueryRowContext(ctx, `SELECT id FROM incidents
		WHERE status NOT IN ('closed','false_alarm') AND duplicate_of IS NULL
		  AND created_at > now() - make_interval(secs => $4)
		  AND ST_DWithin(location, ST_SetSRID(ST_MakePoint($2,$1),4326)::geography, $3)
		ORDER BY created_at LIMIT 1`, lat, lng, radius, window.Seconds()).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &id, nil
}

func (s *Store) GetIncident(ctx context.Context, q Q, id int64, lock bool) (*model.Incident, error) {
	sqlq := `SELECT ` + incCols + incFrom + ` WHERE i.id=$1`
	if lock {
		sqlq += ` FOR UPDATE OF i`
	}
	i, err := scanIncident(q.QueryRowContext(ctx, sqlq, id))
	if err != nil {
		return nil, one(err)
	}
	return &i, nil
}

func (s *Store) GetIncidentByCode(ctx context.Context, code string) (*model.Incident, error) {
	i, err := scanIncident(s.DB.QueryRowContext(ctx, `SELECT `+incCols+incFrom+` WHERE i.code=$1`, code))
	if err != nil {
		return nil, one(err)
	}
	return &i, nil
}

// ListIncidents: filter = "active" | "all" | một trạng thái cụ thể.
func (s *Store) ListIncidents(ctx context.Context, filter string, limit int) ([]model.Incident, error) {
	where := ""
	args := []any{limit}
	switch filter {
	case "", "active":
		where = ` WHERE i.status NOT IN ('closed','false_alarm')`
	case "all":
	default:
		where = ` WHERE i.status=$2`
		args = append(args, filter)
	}
	rows, err := s.DB.QueryContext(ctx, `SELECT `+incCols+incFrom+where+` ORDER BY i.priority DESC, i.created_at DESC LIMIT $1`, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.Incident{}
	for rows.Next() {
		i, err := scanIncident(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, i)
	}
	return out, rows.Err()
}

func (s *Store) SetIncidentStatus(ctx context.Context, q Q, id int64, status string) error {
	_, err := q.ExecContext(ctx, `UPDATE incidents SET status=$2, updated_at=now(),
		verified_at=CASE WHEN $2='verified' AND verified_at IS NULL THEN now() ELSE verified_at END,
		closed_at=CASE WHEN $2 IN ('closed','false_alarm') THEN now() ELSE closed_at END WHERE id=$1`, id, status)
	return err
}

func (s *Store) Classify(ctx context.Context, q Q, id int64, typeID *int64, prio int) error {
	_, err := q.ExecContext(ctx, `UPDATE incidents SET type_id=COALESCE($2,type_id), priority=$3, updated_at=now() WHERE id=$1`, id, typeID, prio)
	return err
}

func (s *Store) SetStream(ctx context.Context, q Q, id int64, active bool) error {
	_, err := q.ExecContext(ctx, `UPDATE incidents SET stream_active=$2, updated_at=now() WHERE id=$1`, id, active)
	return err
}

func (s *Store) SetIncidentLocation(ctx context.Context, id int64, lat, lng, acc float64) error {
	_, err := s.DB.ExecContext(ctx, `UPDATE incidents SET location=ST_SetSRID(ST_MakePoint($3,$2),4326)::geography, accuracy_m=$4, updated_at=now()
		WHERE id=$1 AND status NOT IN ('closed','false_alarm')`, id, lat, lng, acc)
	return err
}

func (s *Store) StreamActiveIDs(ctx context.Context) ([]int64, error) {
	rows, err := s.DB.QueryContext(ctx, `SELECT id FROM incidents WHERE stream_active`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []int64
	for rows.Next() {
		var id int64
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		out = append(out, id)
	}
	return out, rows.Err()
}

// ---------- nhiệm vụ ----------

const asgCols = `a.id,a.incident_id,a.team_id,t.name,a.status,a.note,a.created_at,a.updated_at`

func scanAsg(sc interface{ Scan(...any) error }) (model.Assignment, error) {
	var a model.Assignment
	err := sc.Scan(&a.ID, &a.IncidentID, &a.TeamID, &a.TeamName, &a.Status, &a.Note, &a.CreatedAt, &a.UpdatedAt)
	return a, err
}

func (s *Store) CreateAssignment(ctx context.Context, q Q, incidentID, teamID, by int64) (int64, error) {
	var id int64
	err := q.QueryRowContext(ctx, `INSERT INTO assignments(incident_id,team_id,assigned_by) VALUES($1,$2,$3) RETURNING id`, incidentID, teamID, by).Scan(&id)
	return id, err
}

func (s *Store) GetAssignment(ctx context.Context, q Q, id int64, lock bool) (*model.Assignment, error) {
	sqlq := `SELECT ` + asgCols + ` FROM assignments a JOIN teams t ON t.id=a.team_id WHERE a.id=$1`
	if lock {
		sqlq += ` FOR UPDATE OF a`
	}
	a, err := scanAsg(q.QueryRowContext(ctx, sqlq, id))
	if err != nil {
		return nil, one(err)
	}
	return &a, nil
}

func (s *Store) AssignmentsOfIncident(ctx context.Context, q Q, incidentID int64) ([]model.Assignment, error) {
	rows, err := q.QueryContext(ctx, `SELECT `+asgCols+` FROM assignments a JOIN teams t ON t.id=a.team_id WHERE a.incident_id=$1 ORDER BY a.id`, incidentID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.Assignment{}
	for rows.Next() {
		a, err := scanAsg(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, a)
	}
	return out, rows.Err()
}

func (s *Store) SetAssignment(ctx context.Context, q Q, id int64, status, note string) error {
	_, err := q.ExecContext(ctx, `UPDATE assignments SET status=$2, note=CASE WHEN $3='' THEN note ELSE $3 END, updated_at=now() WHERE id=$1`, id, status, note)
	return err
}

// AssignmentsOfTeam: nhiệm vụ của một đội (đang xử lý trước, mới nhất trước).
func (s *Store) AssignmentsOfTeam(ctx context.Context, teamID int64, limit int) ([]model.Assignment, error) {
	rows, err := s.DB.QueryContext(ctx, `SELECT `+asgCols+`, `+incCols+`
		FROM assignments a JOIN teams t ON t.id=a.team_id JOIN incidents i ON i.id=a.incident_id
		LEFT JOIN incident_types ty ON ty.id=i.type_id
		WHERE a.team_id=$1
		ORDER BY (a.status IN ('completed','rejected')), a.updated_at DESC LIMIT $2`, teamID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.Assignment{}
	for rows.Next() {
		var a model.Assignment
		var i model.Incident
		var ver, clo sql.NullTime
		if err := rows.Scan(&a.ID, &a.IncidentID, &a.TeamID, &a.TeamName, &a.Status, &a.Note, &a.CreatedAt, &a.UpdatedAt,
			&i.ID, &i.Code, &i.TypeID, &i.TypeName, &i.Priority, &i.Status, &i.Description, &i.ReporterName, &i.ReporterPhone,
			&i.Lat, &i.Lng, &i.AccuracyM, &i.DuplicateOf, &i.StreamActive, &i.CreatedAt, &i.UpdatedAt, &ver, &clo); err != nil {
			return nil, err
		}
		a.Incident = &i
		out = append(out, a)
	}
	return out, rows.Err()
}

func (s *Store) ActiveAssignmentCount(ctx context.Context, q Q, teamID int64) (int, error) {
	var n int
	err := q.QueryRowContext(ctx, `SELECT count(*) FROM assignments WHERE team_id=$1 AND status NOT IN ('completed','rejected')`, teamID).Scan(&n)
	return n, err
}

// ---------- nhật ký ----------

func (s *Store) AddLog(ctx context.Context, q Q, l model.Log) error {
	_, err := q.ExecContext(ctx, `INSERT INTO incident_logs(incident_id,actor_type,actor_name,action,from_status,to_status,note) VALUES($1,$2,$3,$4,$5,$6,$7)`,
		l.IncidentID, l.ActorType, l.ActorName, l.Action, l.FromStatus, l.ToStatus, l.Note)
	return err
}

func (s *Store) ListLogs(ctx context.Context, incidentID int64, limit int) ([]model.Log, error) {
	var conds []string
	args := []any{limit}
	if incidentID > 0 {
		conds = append(conds, fmt.Sprintf("l.incident_id=$%d", len(args)+1))
		args = append(args, incidentID)
	}
	where := ""
	if len(conds) > 0 {
		where = " WHERE " + strings.Join(conds, " AND ")
	}
	rows, err := s.DB.QueryContext(ctx, `SELECT l.id,l.incident_id,i.code,l.actor_type,l.actor_name,l.action,l.from_status,l.to_status,l.note,l.created_at
		FROM incident_logs l JOIN incidents i ON i.id=l.incident_id`+where+` ORDER BY l.id DESC LIMIT $1`, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []model.Log{}
	for rows.Next() {
		var l model.Log
		if err := rows.Scan(&l.ID, &l.IncidentID, &l.IncidentCode, &l.ActorType, &l.ActorName, &l.Action, &l.FromStatus, &l.ToStatus, &l.Note, &l.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, l)
	}
	return out, rows.Err()
}
