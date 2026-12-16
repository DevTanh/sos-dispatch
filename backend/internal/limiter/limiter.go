// Package limiter: giới hạn tần suất theo cửa sổ trượt (trong bộ nhớ).
package limiter

import (
	"sync"
	"time"
)

type Limiter struct {
	mu     sync.Mutex
	limit  int
	window time.Duration
	hits   map[string][]time.Time
}

func New(limit int, window time.Duration) *Limiter {
	l := &Limiter{limit: limit, window: window, hits: map[string][]time.Time{}}
	go l.gc()
	return l
}

// Allow ghi nhận một lần gọi; trả về false và thời gian chờ nếu vượt giới hạn.
func (l *Limiter) Allow(key string) (bool, time.Duration) {
	if key == "" {
		return true, 0
	}
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	cut := now.Add(-l.window)
	h := l.hits[key]
	i := 0
	for i < len(h) && h[i].Before(cut) {
		i++
	}
	h = h[i:]
	if len(h) >= l.limit {
		l.hits[key] = h
		return false, h[0].Add(l.window).Sub(now)
	}
	l.hits[key] = append(h, now)
	return true, 0
}

// Check chỉ kiểm tra, không ghi nhận.
func (l *Limiter) Check(key string) (bool, time.Duration) {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	cut := now.Add(-l.window)
	n, first := 0, time.Time{}
	for _, t := range l.hits[key] {
		if t.After(cut) {
			if n == 0 {
				first = t
			}
			n++
		}
	}
	if n >= l.limit {
		return false, first.Add(l.window).Sub(now)
	}
	return true, 0
}

func (l *Limiter) Record(key string) {
	if key == "" {
		return
	}
	l.mu.Lock()
	l.hits[key] = append(l.hits[key], time.Now())
	l.mu.Unlock()
}

func (l *Limiter) gc() {
	for range time.Tick(time.Minute) {
		l.mu.Lock()
		cut := time.Now().Add(-l.window)
		for k, h := range l.hits {
			if len(h) == 0 || h[len(h)-1].Before(cut) {
				delete(l.hits, k)
			}
		}
		l.mu.Unlock()
	}
}
