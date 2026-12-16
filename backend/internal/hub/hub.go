// Package hub: phân phối sự kiện thời gian thực tới các kết nối WebSocket.
package hub

import (
	"encoding/json"
	"sync"
)

type Event struct {
	Type string `json:"type"`
	Data any    `json:"data"`
}

type Client struct {
	Send   chan []byte
	Role   string
	TeamID int64
	UserID int64
}

type Hub struct {
	mu      sync.RWMutex
	clients map[*Client]struct{}
}

func New() *Hub { return &Hub{clients: map[*Client]struct{}{}} }

func (h *Hub) Add(c *Client) {
	h.mu.Lock()
	h.clients[c] = struct{}{}
	h.mu.Unlock()
}

func (h *Hub) Remove(c *Client) {
	h.mu.Lock()
	if _, ok := h.clients[c]; ok {
		delete(h.clients, c)
		close(c.Send)
	}
	h.mu.Unlock()
}

func (h *Hub) send(e Event, match func(*Client) bool) {
	b, err := json.Marshal(e)
	if err != nil {
		return
	}
	h.mu.RLock()
	defer h.mu.RUnlock()
	for c := range h.clients {
		if !match(c) {
			continue
		}
		select {
		case c.Send <- b:
		default: // client chậm: bỏ qua gói này
		}
	}
}

// ToStaff gửi cho cán bộ trực ban và quản trị viên.
func (h *Hub) ToStaff(e Event) {
	h.send(e, func(c *Client) bool { return c.Role == "dispatcher" || c.Role == "admin" })
}

// ToTeam gửi cho các kết nối của một đội.
func (h *Hub) ToTeam(teamID int64, e Event) {
	h.send(e, func(c *Client) bool { return c.Role == "team" && c.TeamID == teamID })
}
