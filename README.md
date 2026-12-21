# SOS Dispatch — Hệ thống tiếp nhận và xử lý sự cố khẩn cấp theo vị trí thời gian thực

Đồ án tốt nghiệp — Vũ Tuấn Anh (2221050417), CNPM K67C, GVHD: ThS. Ngô Hùng Long.

> **Nguyên mẫu nghiên cứu.** Không thay thế 113/114/115, không dùng cho cấp cứu thật. Chỉ dùng dữ liệu mô phỏng.

## Kiến trúc
Người báo tin (web, không đăng nhập) → GPS + video WebRTC (WHIP) → **MediaMTX** → trực ban xem (WHEP).
Backend **Go** (REST + WebSocket) + **PostgreSQL/PostGIS**; giao diện **React + TypeScript + Tailwind**, bản đồ **Goong Map**; **Caddy** làm HTTPS và reverse proxy; **coturn** cho STUN/TURN.

```
backend/    Go: cmd/server, cmd/simteams, internal/{httpapi,service,store,hub,auth,limiter,media}, migrations (Goose)
frontend/   React + TS: người báo tin, điều hành, đội hiện trường
deploy/     Caddyfile, mediamtx.yml, Dockerfile.web, Dockerfile.migrate
docs/       đề cương, ADR, biên bản góp ý, bảo mật & riêng tư, truy vết, kết quả GO/NO-GO
scripts/    migrate-psql.sh, run_e2e.sh
e2e/        kịch bản kiểm thử đầu–cuối (Playwright)
```

## Chạy thử
Yêu cầu: Docker Desktop (hoặc Docker Engine + Compose v2).
```
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
# sửa .env: POSTGRES_PASSWORD, JWT_SECRET, TURN_SECRET; đặt SEED_DEMO=true nếu muốn tài khoản mẫu
docker compose up -d --build
```
- Điều hành: `https://localhost:8443/login` (chứng chỉ tự ký; bỏ qua cảnh báo trình duyệt).
- Người báo tin: `https://localhost:8443/`. Đội hiện trường: đăng nhập tài khoản vai trò đội.
- Tài khoản mẫu (chỉ khi `SEED_DEMO=true`, **không dùng ngoài máy thử**): xem `backend/internal/service`.
- Dừng và xóa dữ liệu: `docker compose down -v`.

Kiểm thử đầu–cuối (Linux/WSL): `bash scripts/run_e2e.sh`.

## Phạm vi và hạn chế đã biết
- **Đã kiểm chứng:** luồng SOS → dashboard → điều động → đóng sự cố (E2E 31 bước); iPhone Safari phát video qua HTTPS trên Wi-Fi (21/12/2026, xem [docs/go-no-go/README.md](docs/go-no-go/README.md)).
- **Chưa kiểm chứng:** mạng 4G, TURN/NAT thực tế, triển khai VPS có tên miền, độ trễ glass-to-glass. Lý do và kế hoạch bù: [docs/THAY_DOI_PHAM_VI.md](docs/THAY_DOI_PHAM_VI.md).
- Yêu cầu → mã nguồn → kiểm thử: [docs/TRUY_VET_YEU_CAU.md](docs/TRUY_VET_YEU_CAU.md). Bảo mật và riêng tư: [docs/BAO_MAT_VA_RIENG_TU.md](docs/BAO_MAT_VA_RIENG_TU.md).
- Lịch sử nhận xét và phản hồi: [docs/feedback/](docs/feedback/).

## Quy ước làm việc
- Nhánh: `main` (ổn định, demo được) ← `dev` ← `feature/*`. Gộp bằng Pull Request.
- Commit theo Conventional Commits: `feat(api): …`, `fix(web): …`, `docs: …`; gắn mã yêu cầu (FR07, NFR03…) trong mô tả.
- Không commit khóa/mật khẩu: dùng `.env` (đã ignore).
- Kế thừa: [REUSE.md](REUSE.md). Sử dụng AI: [AI_LOG.md](AI_LOG.md).
