// Package model: kiểu dữ liệu và máy trạng thái của sự cố, nhiệm vụ.
package model

import "time"

const (
	IncNew        = "new"
	IncVerified   = "verified"
	IncDispatched = "dispatched"
	IncInProgress = "in_progress"
	IncClosed     = "closed"
	IncFalse      = "false_alarm"
)

const (
	AsgAssigned  = "assigned"
	AsgAccepted  = "accepted"
	AsgEnRoute   = "en_route"
	AsgArrived   = "arrived"
	AsgWorking   = "working"
	AsgCompleted = "completed"
	AsgRejected  = "rejected"
)

// Chuyển trạng thái hợp lệ của một nhiệm vụ (đội xử lý): khớp Hình 2-6 của báo cáo.
var AssignmentNext = map[string][]string{
	AsgAssigned: {AsgAccepted, AsgRejected},
	AsgAccepted: {AsgEnRoute},
	AsgEnRoute:  {AsgArrived},
	AsgArrived:  {AsgWorking},
	AsgWorking:  {AsgCompleted},
}

func CanAssignment(from, to string) bool {
	for _, s := range AssignmentNext[from] {
		if s == to {
			return true
		}
	}
	return false
}

func ActiveIncident(status string) bool {
	return status != IncClosed && status != IncFalse
}

type User struct {
	ID       int64  `json:"id"`
	Username string `json:"username"`
	FullName string `json:"fullName"`
	Role     string `json:"role"`
	TeamID   *int64 `json:"teamId"`
	TeamName string `json:"teamName,omitempty"`
	Active   bool   `json:"active"`
}

type Team struct {
	ID       int64      `json:"id"`
	Code     string     `json:"code"`
	Name     string     `json:"name"`
	Kind     string     `json:"kind"`
	Status   string     `json:"status"`
	Lat      *float64   `json:"lat"`
	Lng      *float64   `json:"lng"`
	LastSeen *time.Time `json:"lastSeen"`
	Online   bool       `json:"online"`
	Active   bool       `json:"active"`
	DistM    *float64   `json:"distanceM,omitempty"`
}

type IncidentType struct {
	ID              int64  `json:"id"`
	Code            string `json:"code"`
	Name            string `json:"name"`
	DefaultPriority int    `json:"defaultPriority"`
	Active          bool   `json:"active"`
}

type Incident struct {
	ID            int64        `json:"id"`
	Code          string       `json:"code"`
	TypeID        *int64       `json:"typeId"`
	TypeName      string       `json:"typeName"`
	Priority      int          `json:"priority"`
	Status        string       `json:"status"`
	Description   string       `json:"description"`
	ReporterName  string       `json:"reporterName"`
	ReporterPhone string       `json:"reporterPhone"`
	Lat           float64      `json:"lat"`
	Lng           float64      `json:"lng"`
	AccuracyM     float64      `json:"accuracyM"`
	DuplicateOf   *int64       `json:"duplicateOf"`
	StreamActive  bool         `json:"streamActive"`
	CreatedAt     time.Time    `json:"createdAt"`
	UpdatedAt     time.Time    `json:"updatedAt"`
	VerifiedAt    *time.Time   `json:"verifiedAt"`
	ClosedAt      *time.Time   `json:"closedAt"`
	Assignments   []Assignment `json:"assignments,omitempty"`
}

type Assignment struct {
	ID         int64     `json:"id"`
	IncidentID int64     `json:"incidentId"`
	TeamID     int64     `json:"teamId"`
	TeamName   string    `json:"teamName"`
	Status     string    `json:"status"`
	Note       string    `json:"note"`
	CreatedAt  time.Time `json:"createdAt"`
	UpdatedAt  time.Time `json:"updatedAt"`
	Incident   *Incident `json:"incident,omitempty"`
}

type Log struct {
	ID           int64     `json:"id"`
	IncidentID   int64     `json:"incidentId"`
	IncidentCode string    `json:"incidentCode,omitempty"`
	ActorType    string    `json:"actorType"`
	ActorName    string    `json:"actorName"`
	Action       string    `json:"action"`
	FromStatus   string    `json:"fromStatus"`
	ToStatus     string    `json:"toStatus"`
	Note         string    `json:"note"`
	CreatedAt    time.Time `json:"createdAt"`
}
