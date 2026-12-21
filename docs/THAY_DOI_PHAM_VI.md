# Thay đổi phạm vi kiểm chứng: bỏ mạng 4G khỏi mốc GO/NO-GO

| Mục | Nội dung |
|---|---|
| Mã | TĐPV-01 |
| Ngày quyết định | 21/12/2026 (ngày mốc GO/NO-GO) |
| Người quyết định | Vũ Tuấn Anh |
| Xác nhận của GVHD | _[điền: đã báo ngày…, phản hồi…; đính ảnh chụp tin nhắn vào `docs/feedback/`]_ |

## Nội dung gốc
Đề cương (rủi ro R1): "GO khi iPhone Safari phát liên tục ≥ 5 phút lên MediaMTX qua HTTPS (**Wi-Fi, 4G**), độ trễ < 3 s." Chỉ tiêu M5 (đề cương bản đầy đủ) là ma trận thiết bị × mạng, trong đó có mạng 4G.

## Nội dung sau thay đổi
- Tiêu chí GO chỉ kiểm tra **iPhone Safari qua Wi-Fi**.
- M5 thu hẹp còn các tổ hợp thiết bị trên Wi-Fi; các tổ hợp 4G đánh dấu **"ngoài phạm vi, chưa kiểm chứng"**.

## Lý do
Kiểm chứng 4G cần máy chủ nhận được kết nối UDP từ Internet và có HTTPS trên tên miền thật. Đã thử hai hướng miễn phí (máy cá nhân với chuyển tiếp cổng; VPS miễn phí) nhưng không thực hiện được trong thời hạn mốc. Theo nhận xét V2 (14/12, mục 9) của GVHD, việc thu hẹp tiêu chí GO còn một luồng ngắn trên iPhone qua Wi-Fi là phương án có thể chấp nhận để tránh quyết định NO-GO giả.

## Tác động (những gì **không** còn được khẳng định)
| Hạng mục | Tình trạng |
|---|---|
| TURN / NAT traversal (coturn) | Đã cấu hình trong `docker-compose.yml`, **chưa kiểm chứng thực tế** |
| Hoạt động trên mạng di động và CGNAT | Chưa kiểm chứng. Giới hạn tần suất theo IP có thể chặn nhầm người dùng chung IP (xem `BAO_MAT_VA_RIENG_TU.md`) |
| Độ trễ thực tế qua Internet (NFR01, NFR02) | Chưa đo; số đo hiện có là trên localhost / Wi-Fi nội bộ |
| Triển khai trên VPS với Let's Encrypt | Chưa thử; lần thử dùng Cloudflare quick tunnel |

## Phạm vi vẫn được kiểm chứng
iPhone Safari phát WHIP, dashboard xem WHEP qua HTTPS trên Wi-Fi (xem `docs/go-no-go/README.md`), cùng 31 bước E2E trên máy phát triển.

## Phương án khi demo / bảo vệ
Demo cục bộ hoặc qua Wi-Fi riêng với HTTPS tunnel; nói rõ trước hội đồng rằng 4G chưa được kiểm chứng.

## Kế hoạch bù
Làm lượt 4G và đo M1–M5 trên VPS có tên miền trước tuần 9 (26/01–01/02/2027) nếu có VPS (ví dụ Azure for Students hoặc VPS mượn). Nếu không có, ghi mục này vào "Hạn chế và hướng phát triển" của báo cáo.
