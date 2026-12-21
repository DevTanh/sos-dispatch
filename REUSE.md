# Khai báo kế thừa

| Thành phần | Giấy phép | Phần dùng | Phần tự làm |
|---|---|---|---|
| MediaMTX | MIT | Máy chủ WebRTC WHIP/WHEP | `deploy/mediamtx.yml`, xác thực qua Backend (`/internal/media/auth`) |
| Goose | MIT | Chạy migration | `backend/migrations/*.sql` |
| coturn | BSD | STUN/TURN | Cấu hình, cấp thông tin TURN ngắn hạn |
| PostgreSQL / PostGIS | PostgreSQL / GPL-2.0+ | CSDL, ST_DWithin, KNN | Schema, truy vấn (`store`) |
| React, react-router-dom, Tailwind CSS, Vite | MIT | Khung giao diện | Toàn bộ trang và thành phần trong `frontend/src` |
| lucide-react | ISC | Bộ icon | Cách dùng trong giao diện |
| Barlow, Barlow Semi Condensed (qua `@fontsource`) | SIL OFL 1.1 | Phông chữ, đóng gói cùng ứng dụng | — |
| Goong Map (goong-js) | Điều khoản dịch vụ Goong | Bản đồ | `MapView.tsx` |
| Caddy | Apache-2.0 | HTTPS, reverse proxy | `deploy/Caddyfile` |
| Thư viện Go: golang-jwt/jwt, lib/pq, coder/websocket | MIT / MIT / ISC | JWT, driver, WebSocket | Phần còn lại của backend |
| cloudflared (Cloudflare quick tunnel) | Apache-2.0 | Công cụ thử HTTPS khi kiểm tra iPhone, **không** nằm trong sản phẩm | — |

> Đối chiếu lại với `backend/go.mod` và `frontend/package.json` khi thêm thư viện mới.
