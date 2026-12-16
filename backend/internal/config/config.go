// Package config đọc cấu hình từ biến môi trường.
package config

import (
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	Addr             string
	DatabaseURL      string
	JWTSecret        string
	MediaAPIURL      string // MediaMTX Control API (mạng nội bộ)
	MediaBasePath    string // đường dẫn công khai tới MediaMTX qua reverse proxy
	GoongMapTilesKey string
	StunURLs         []string
	TurnURLs         []string
	TurnSecret       string
	SOSLimit         int
	SOSWindow        time.Duration
	TrustProxy       bool
	SeedDemo         bool
	HeartbeatTimeout time.Duration
	StaticDir        string
	WSOrigins        []string
}

func Load() Config {
	return Config{
		Addr:             env("ADDR", ":8080"),
		DatabaseURL:      env("DATABASE_URL", "postgres://sos:sos@localhost:5432/sos?sslmode=disable"),
		JWTSecret:        env("JWT_SECRET", "dev-secret-change-me"),
		MediaAPIURL:      env("MEDIA_API_URL", "http://localhost:9997"),
		MediaBasePath:    env("MEDIA_BASE_PATH", "/media"),
		GoongMapTilesKey: env("GOONG_MAPTILES_KEY", ""),
		StunURLs:         list(env("STUN_URLS", "stun:stun.l.google.com:19302")),
		TurnURLs:         list(env("TURN_URLS", "")),
		TurnSecret:       env("TURN_SECRET", ""),
		SOSLimit:         envInt("SOS_LIMIT", 3),
		SOSWindow:        time.Duration(envInt("SOS_WINDOW_MIN", 10)) * time.Minute,
		TrustProxy:       env("TRUST_PROXY", "false") == "true",
		SeedDemo:         env("SEED_DEMO", "false") == "true",
		HeartbeatTimeout: time.Duration(envInt("HEARTBEAT_TIMEOUT_SEC", 30)) * time.Second,
		StaticDir:        env("STATIC_DIR", ""),
		WSOrigins:        list(env("WS_ORIGINS", "*")),
	}
}

func env(k, d string) string {
	if v := os.Getenv(k); v != "" {
		return v
	}
	return d
}

func envInt(k string, d int) int {
	if v, err := strconv.Atoi(os.Getenv(k)); err == nil {
		return v
	}
	return d
}

func list(s string) []string {
	var out []string
	for _, p := range strings.Split(s, ",") {
		if p = strings.TrimSpace(p); p != "" {
			out = append(out, p)
		}
	}
	return out
}
