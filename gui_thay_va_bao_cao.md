# Bản nháp (KHÔNG commit vào repo): tin gửi thầy và đoạn cho báo cáo

## 1. Tin nhắn gửi GVHD
Em chào thầy. Em báo kết quả mốc GO/NO-GO ngày 21/12:
- iPhone 11 Pro Max (iOS 18.3, Safari) bật camera qua HTTPS, phát video lên MediaMTX; dashboard điều hành xem được video trực tiếp, cùng một mạng Wi-Fi. Em đã lưu ảnh làm bằng chứng trong `docs/go-no-go/` của repo.
- Em chưa kiểm chứng mạng 4G (và TURN/NAT) vì chưa có IP công cộng hoặc VPS trong thời hạn mốc; em đã thử máy cá nhân và VPS miễn phí nhưng không thực hiện được. Em ghi rõ việc này ở `docs/THAY_DOI_PHAM_VI.md`.
- Hai điểm em còn phải đo bằng số: phát liên tục ≥ 5 phút và độ trễ (hiện quan sát khoảng 3 giây từ lúc cấp quyền camera đến khi có hình).
Em xin thầy cho ý kiến: em thu hẹp tiêu chí GO còn Wi-Fi, bù lượt 4G trên VPS trước tuần 9 nếu có điều kiện, như vậy có được không ạ? Em cảm ơn thầy.

(Sau khi thầy trả lời: chụp màn hình, lưu vào `docs/feedback/` và điền ô "Xác nhận của GVHD" trong `THAY_DOI_PHAM_VI.md`.)

## 2. Đoạn "Hạn chế và hướng phát triển" cho báo cáo
**Hạn chế.** Hệ thống mới được kiểm chứng trên mạng Wi-Fi nội bộ: iPhone Safari phát video qua HTTPS và dashboard xem được trực tiếp. Mạng di động 4G, cơ chế TURN/NAT traversal và triển khai trên VPS có tên miền riêng chưa được kiểm chứng do không có hạ tầng công khai trong thời hạn mốc GO/NO-GO (xem TĐPV-01). Độ trễ video mới được quan sát ước lượng khoảng 3 giây từ lúc cấp quyền camera đến khi có hình, chưa đo glass-to-glass. Giới hạn tần suất theo IP có thể chặn nhầm người dùng chung IP trên mạng di động (CGNAT).

**Hướng phát triển.** (1) Triển khai trên VPS có tên miền, kiểm chứng 4G và TURN, đo M1–M5 theo phương pháp trong đề cương. (2) Chuyển giới hạn chống lạm dụng sang tính theo thiết bị. (3) Thêm màn hình đồng ý trước khi bật camera và tác vụ xóa dữ liệu quá hạn. (4) Bổ sung kiểm thử đơn vị và CI.
