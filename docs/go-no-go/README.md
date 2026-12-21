# Kết quả mốc GO/NO-GO — 21/12/2026

**Quyết định: GO có điều kiện.** iPhone Safari phát được video lên MediaMTX và dashboard xem được qua HTTPS trên Wi-Fi. Phần mạng 4G được đưa ra ngoài phạm vi (xem [../THAY_DOI_PHAM_VI.md](../THAY_DOI_PHAM_VI.md)). Hai tiêu chí về thời lượng và độ trễ chưa được đo bằng số (xem bảng bên dưới).

## Tiêu chí gốc (đề cương, rủi ro R1)
"GO khi iPhone Safari phát liên tục ≥ 5 phút lên MediaMTX qua HTTPS (Wi-Fi, 4G), độ trễ < 3 s. NO-GO: B1 – signaling WebSocket đơn giản; không đạt thì B2 – ảnh JPEG mỗi giây."

## Môi trường thử
| Hạng mục | Giá trị |
|---|---|
| Thời điểm | 21/12/2026, 11:29–11:31 (SOS ghi nhận lúc 11:29:40 theo dashboard) |
| Thiết bị phát | iPhone 11 Pro Max, iOS 18.3, Safari |
| Thiết bị xem | Laptop (Windows), trình duyệt trên dashboard điều hành |
| Mạng | iPhone và laptop **cùng một mạng Wi-Fi** |
| HTTPS | Cloudflare quick tunnel (`*.trycloudflare.com`); ổ khóa hiển thị trên Safari |
| Máy chủ | Docker Compose trên laptop cá nhân (không phải VPS) |
| Mã nguồn | nhánh `feature/ui-redesign` / `dev` tại thời điểm thử |

## Kết quả theo tiêu chí
| Tiêu chí | Kết quả | Mức bằng chứng |
|---|---|---|
| Safari iOS bật được camera/micro qua HTTPS | **Đạt** | Ảnh 1 (hộp thoại xin quyền) |
| Phát WHIP lên MediaMTX | **Đạt**: nhãn "Đang phát" trên iPhone | Ảnh 2 |
| Dashboard xem WHEP có hình | **Đạt**: nhãn "Trực tiếp", có khung hình | Ảnh 3 |
| Cảnh báo SOS lên dashboard | Gần như tức thời khi bấm SOS | Quan sát, **chưa đo bằng số** |
| Độ trễ < 3 s | **Ở mức biên**: khoảng 3 giây từ lúc cấp quyền camera đến khi dashboard có hình | Ước lượng bằng mắt; gồm thời gian dựng kết nối; **chưa đo glass-to-glass** |
| Phát liên tục ≥ 5 phút | **Chưa xác nhận đủ**: quan sát thấy phát ổn định, không giật, nhưng chưa ghi giờ kết thúc. Ảnh chỉ trải trong khoảng 11:29–11:31 | Chưa có giờ bắt đầu/kết thúc |
| Wi-Fi | **Đạt** | Như trên |
| 4G | **Ngoài phạm vi** | [THAY_DOI_PHAM_VI.md](../THAY_DOI_PHAM_VI.md) |

## Lượt bổ sung để đóng tiêu chí 5 phút (điền khi đã làm)
| Giờ bắt đầu | Giờ kết thúc | Thời lượng liên tục | Có giật/đứng? | Bằng chứng |
|---|---|---|---|---|
| _chưa thực hiện_ | | | | |

## Bằng chứng lưu kèm (`evidence/`)
1. `2026-12-21_1129_iphone_hop_thoai_quyen_camera.jpg`: iPhone xin quyền camera/micro, đã có mã sự cố.
2. `2026-12-21_1130_iphone_dang_phat.jpg`: iPhone đang phát video.
3. `2026-12-21_1131_dashboard_thay_video.png`: dashboard nhận SOS mới và hiển thị video "Trực tiếp".

Không có video quay màn hình; sẽ trình diễn lại trực tiếp khi cần.

## Hạn chế của lần thử này
- Cùng mạng Wi-Fi nên **không kiểm tra được TURN và NAT traversal**; kết quả không suy ra được cho mạng di động.
- Máy chủ là laptop cá nhân, không có độ trễ đường truyền Internet thực.
- HTTPS do Cloudflare quick tunnel cấp, khác với Let's Encrypt trực tiếp trên tên miền riêng.
- Địa chỉ tunnel thay đổi mỗi lần chạy.

## Kế hoạch bù
Làm lượt thử 4G và đo lại trên VPS có tên miền trước tuần 9 (26/01–01/02/2027) nếu có VPS (xem THAY_DOI_PHAM_VI).
