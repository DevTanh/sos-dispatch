// simteams: giả lập các đội xử lý hiện trường (đăng nhập + gửi vị trí định kỳ) để demo khi chưa có điện thoại.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"math/rand"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/coder/websocket"
)

func main() {
	api := flag.String("api", "http://localhost:8080", "địa chỉ backend")
	n := flag.Int("n", 3, "số đội (doi1..doiN)")
	every := flag.Duration("every", 5*time.Second, "chu kỳ gửi vị trí")
	lat := flag.Float64("lat", 21.0285, "vĩ độ trung tâm")
	lng := flag.Float64("lng", 105.8542, "kinh độ trung tâm")
	flag.Parse()
	for i := 1; i <= *n; i++ {
		go run(*api, fmt.Sprintf("doi%d", i), "doi123", *lat+(rand.Float64()-0.5)*0.04, *lng+(rand.Float64()-0.5)*0.04, *every)
	}
	log.Printf("đang giả lập %d đội, Ctrl+C để dừng", *n)
	select {}
}

func run(api, user, pass string, lat, lng float64, every time.Duration) {
	body, _ := json.Marshal(map[string]string{"username": user, "password": pass})
	res, err := http.Post(api+"/api/v1/auth/login", "application/json", bytes.NewReader(body))
	if err != nil || res.StatusCode != 200 {
		log.Printf("%s: đăng nhập thất bại", user)
		return
	}
	var out struct{ Token string }
	json.NewDecoder(res.Body).Decode(&out)
	res.Body.Close()
	u, _ := url.Parse(api)
	scheme := "ws"
	if u.Scheme == "https" {
		scheme = "wss"
	}
	ws := scheme + "://" + u.Host + "/ws?token=" + url.QueryEscape(out.Token)
	ctx := context.Background()
	for {
		c, _, err := websocket.Dial(ctx, ws, nil)
		if err != nil {
			log.Printf("%s: %v", user, err)
			time.Sleep(3 * time.Second)
			continue
		}
		log.Printf("%s: đã kết nối", user)
		go func() { // đọc để xử lý ping/pong
			for {
				if _, _, err := c.Read(ctx); err != nil {
					return
				}
			}
		}()
		for {
			lat += (rand.Float64() - 0.5) * 0.0004
			lng += (rand.Float64() - 0.5) * 0.0004
			msg := fmt.Sprintf(`{"type":"team.location","data":{"lat":%f,"lng":%f}}`, lat, lng)
			if err := c.Write(ctx, websocket.MessageText, []byte(strings.TrimSpace(msg))); err != nil {
				break
			}
			time.Sleep(every)
		}
	}
}
