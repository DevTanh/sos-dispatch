# SOS Dispatch — Hệ thống tiếp nhận và xử lý sự cố khẩn cấp theo vị trí thời gian thực

Đồ án tốt nghiệp — Vũ Tuấn Anh (2221050417), CNPM K67C, GVHD: ThS. Ngô Hùng Long.

> **Nguyên mẫu nghiên cứu.** Không thay thế 113/114/115, không dùng cho cấp cứu thật. Chỉ dùng dữ liệu mô phỏng.

## Kiến trúc
Người báo tin (web, không đăng nhập) → GPS + video WebRTC (WHIP) → **MediaMTX** → trực ban xem (WHEP).
Backend **Go** (REST + WebSocket) + **PostgreSQL/PostGIS**; giao diện **React + TypeScript + Tailwind**, bản đồ **Goong Map**; **Caddy** làm HTTPS và reverse proxy.

```
backend/    Go: cmd/server, cmd/simteams, internal/{httpapi,service,store,hub,auth,limiter,media}, migrations (Goose)
frontend/   React + TS: người báo tin, điều hành, đội hiện trường
deploy/     Caddyfile, mediamtx.yml, Dockerfile.web, Dockerfile.migrate
docs/       đề cương, ADR, biên bản góp ý, bảo mật & riêng tư, ma trận truy vết
scripts/    migrate-psql.sh (dự phòng khi không dùng Goose)
e2e/        kịch bản kiểm thử đầu–cuối
```

## Trạng thái
Xem [docs/TRUY_VET_YEU_CAU.md](docs/TRUY_VET_YEU_CAU.md) (mục "Chưa đo / Chưa thử" là việc còn lại) và [docs/BAO_MAT_VA_RIENG_TU.md](docs/BAO_MAT_VA_RIENG_TU.md).

## Chạy thử (cục bộ)
Đang bổ sung `docker-compose.yml`, `frontend/package.json`… (xem issue "Hoàn thiện khung dự án").
```
cp .env.example .env     # điền giá trị
docker compose up --build
```

## Quy ước làm việc
- Nhánh: `main` (ổn định, đã demo được) ← `dev` ← `feature/*`. Gộp bằng Pull Request.
- Commit theo Conventional Commits: `feat(api): …`, `fix(web): …`, `docs: …`; gắn mã yêu cầu (FR07, NFR03…) trong mô tả.
- Không commit khóa/mật khẩu: dùng `.env` (đã ignore), quét bằng gitleaks.
- Kế thừa: [REUSE.md](REUSE.md). Sử dụng AI: [AI_LOG.md](AI_LOG.md).
