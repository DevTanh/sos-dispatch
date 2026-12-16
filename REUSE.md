# Khai báo kế thừa

| Thành phần | Giấy phép | Phần dùng | Phần tự làm |
|---|---|---|---|
| MediaMTX | MIT | Máy chủ WebRTC WHIP/WHEP | `deploy/mediamtx.yml`, xác thực qua Backend (`/internal/media/auth`) |
| Goose | MIT | Chạy migration | `backend/migrations/*.sql` |
| coturn | BSD | STUN/TURN | Cấu hình, cấp thông tin TURN ngắn hạn |
| PostgreSQL / PostGIS | PostgreSQL / GPL-2.0+ | CSDL, ST_DWithin, KNN | Schema, truy vấn (`store`) |
| React, Tailwind, Vite | MIT | Khung giao diện | Toàn bộ trang và thành phần trong `frontend/src` |
| Goong Map (goong-js) | Điều khoản dịch vụ Goong | Bản đồ | `MapView.tsx` |
| Caddy | Apache-2.0 | HTTPS, reverse proxy | `deploy/Caddyfile` |
| Thư viện Go: golang-jwt/jwt, lib/pq, coder/websocket | MIT / MIT / ISC | JWT, driver, WebSocket | Phần còn lại của backend |

> Rà soát lại bảng này khi có `package.json` (liệt kê thêm thư viện frontend).
