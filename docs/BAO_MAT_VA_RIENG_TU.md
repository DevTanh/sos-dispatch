# Giới hạn trách nhiệm, dữ liệu cá nhân và bảo mật

## Giới hạn trách nhiệm
Hệ thống là **nguyên mẫu nghiên cứu** của đồ án tốt nghiệp, **không thay thế** các tổng đài khẩn cấp 113/114/115 và không được dùng cho cứu nạn thật khi chưa qua kiểm định và cho phép của cơ quan có thẩm quyền. Giao diện người báo tin luôn hiển thị cảnh báo này kèm liên kết gọi 113/114/115.

## Dữ liệu cá nhân được thu thập
| Dữ liệu | Mục đích | Ai xem được | Ghi chú |
|---|---|---|---|
| Vị trí GPS, độ chính xác | Xác định nơi xảy ra sự cố, gợi ý đội | Trực ban, quản trị; đội được giao | Bắt buộc để xử lý |
| Video/âm thanh trực tiếp | Xác minh sự cố | Trực ban, quản trị (token xem 10 phút, theo từng sự cố) | **Không ghi lại/lưu trữ**: MediaMTX chỉ chuyển tiếp |
| Tên, số điện thoại | Liên hệ người báo | Trực ban, quản trị; đội được giao | Tùy chọn |
| IP, mã thiết bị | Chống lạm dụng | Chỉ lưu trong CSDL | Cần chính sách xóa định kỳ |

Cơ sở pháp lý và quyền của chủ thể dữ liệu cần đối chiếu **Nghị định 13/2023/NĐ-CP** về bảo vệ dữ liệu cá nhân (sinh viên cần tự đọc và hoàn thiện mục này trong báo cáo).

## Việc cần hoàn thiện trước khi bảo vệ
- Quy định thời hạn lưu và cơ chế xóa dữ liệu sự cố cũ (hiện chưa có tác vụ tự động xóa).
- Hộp thoại xin đồng ý rõ ràng trước khi bật camera (hiện dựa vào hộp thoại xin quyền của trình duyệt và dòng thông báo trên trang).
- Hạn chế khóa Goong Map theo tên miền; không đưa khóa vào mã nguồn (đã cấu hình qua biến môi trường).
- Khi thử bằng Cloudflare quick tunnel, tên miền đổi mỗi lần chạy nên **chưa thể** giới hạn khóa Goong theo tên miền cố định. Chỉ dùng khóa thử nghiệm và đổi khóa sau buổi thử. Không đưa file `.env` vào repo hay gửi qua kênh công khai.

## Mô hình bảo mật đã cài đặt
- HTTPS bắt buộc khi triển khai (Caddy). Mật khẩu băm PBKDF2-HMAC-SHA256 (210.000 vòng), JWT HS256 12 giờ.
- Phân quyền theo vai trò ở **Backend** (không chỉ ẩn menu): `dispatcher`, `team`, `admin`.
- Luồng video: token JWT ngắn hạn gắn với **một sự cố** và **một hành động** (phát hoặc xem); MediaMTX gọi Backend để xác thực mỗi yêu cầu; đường dẫn `/internal/*` không được Caddy công khai; Control API của MediaMTX (9997) không mở ra ngoài.
- Chống lạm dụng SOS: giới hạn theo IP và theo thiết bị; IP lấy từ `X-Forwarded-For` chỉ khi `TRUST_PROXY=true`. **Hạn chế (chưa kiểm chứng trên mạng 4G thật):** nhiều người dùng chung IP của nhà mạng 4G (CGNAT) có thể bị chặn nhầm; kẻ tấn công đổi thiết bị/IP vẫn gửi được — đây là lý do vẫn cần bước xác minh của trực ban.
- Giới hạn đăng nhập sai: 10 lần/phút/IP. Truy vấn SQL tham số hóa. Giới hạn kích thước body 1 MB.

## Lưu ý riêng cho môi trường thử bằng tunnel
Khi thử qua Cloudflare quick tunnel (21/12/2026), các yêu cầu HTTP/WebSocket (gồm vị trí, tên, số điện thoại nếu nhập) đi qua hạ tầng của Cloudflare. Luồng media WebRTC đi trực tiếp trong mạng Wi-Fi. Chỉ dùng dữ liệu mô phỏng khi thử; môi trường triển khai thật không dùng tunnel này.
