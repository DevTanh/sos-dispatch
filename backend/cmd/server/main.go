package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"sosapp/internal/auth"
	"sosapp/internal/config"
	"sosapp/internal/httpapi"
	"sosapp/internal/hub"
	"sosapp/internal/media"
	"sosapp/internal/service"
	"sosapp/internal/store"
)

func main() {
	cfg := config.Load()
	if cfg.JWTSecret == "dev-secret-change-me" {
		log.Println("CẢNH BÁO: đang dùng JWT_SECRET mặc định, hãy đặt giá trị bí mật riêng khi triển khai")
	}
	var st *store.Store
	var err error
	for i := 0; i < 30; i++ { // chờ CSDL sẵn sàng khi khởi động cùng Docker Compose
		if st, err = store.Open(cfg.DatabaseURL); err == nil {
			break
		}
		log.Printf("chờ CSDL: %v", err)
		time.Sleep(2 * time.Second)
	}
	if err != nil {
		log.Fatal(err)
	}
	h := hub.New()
	svc := service.New(cfg, st, h, auth.NewSigner(cfg.JWTSecret))
	if cfg.SeedDemo {
		if err := svc.SeedDemo(context.Background()); err != nil {
			log.Fatalf("seed: %v", err)
		}
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	go svc.RunTeamMonitor(ctx)
	go media.Run(ctx, cfg.MediaAPIURL, svc, 2*time.Second)

	srv := &http.Server{Addr: cfg.Addr, Handler: httpapi.New(cfg, svc).Router(), ReadHeaderTimeout: 10 * time.Second}
	go func() {
		<-ctx.Done()
		sc, c := context.WithTimeout(context.Background(), 5*time.Second)
		defer c()
		_ = srv.Shutdown(sc)
	}()
	log.Printf("Backend lắng nghe tại %s", cfg.Addr)
	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}
