// Package media: theo dõi trạng thái luồng WebRTC qua MediaMTX Control API.
package media

import (
	"context"
	"encoding/json"
	"net/http"
	"strconv"
	"strings"
	"time"

	"sosapp/internal/service"
)

// Run hỏi MediaMTX mỗi chu kỳ để biết luồng nào đang phát (đường dẫn dạng sos-<id>),
// từ đó phát hiện luồng bắt đầu / bị đứt (mất kết nối) và báo cho Web điều hành.
func Run(ctx context.Context, apiURL string, svc *service.Service, every time.Duration) {
	cl := &http.Client{Timeout: 3 * time.Second}
	tk := time.NewTicker(every)
	defer tk.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-tk.C:
			ready, ok := fetch(ctx, cl, apiURL)
			if ok {
				svc.SyncStreams(ctx, ready)
			}
		}
	}
}

func fetch(ctx context.Context, cl *http.Client, apiURL string) (map[int64]bool, bool) {
	req, err := http.NewRequestWithContext(ctx, "GET", strings.TrimRight(apiURL, "/")+"/v3/paths/list?itemsPerPage=1000", nil)
	if err != nil {
		return nil, false
	}
	res, err := cl.Do(req)
	if err != nil {
		return nil, false
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return nil, false
	}
	var body struct {
		Items []struct {
			Name  string `json:"name"`
			Ready bool   `json:"ready"`
		} `json:"items"`
	}
	if json.NewDecoder(res.Body).Decode(&body) != nil {
		return nil, false
	}
	out := map[int64]bool{}
	for _, it := range body.Items {
		if it.Ready && strings.HasPrefix(it.Name, "sos-") {
			if id, err := strconv.ParseInt(strings.TrimPrefix(it.Name, "sos-"), 10, 64); err == nil {
				out[id] = true
			}
		}
	}
	return out, true
}
