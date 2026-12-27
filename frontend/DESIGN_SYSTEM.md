# Design System 1.0 (đợt đổi diện mạo)

Quyết định: D-01 làm cả ba phần · D-02 chỉ đổi diện mạo, giữ luồng và API · D-03 theo Stop AI Slop, có ngoại lệ khẩn cấp.

## Nguyên tắc
1. Nền trung tính, màu chỉ dùng để mang nghĩa.
2. Việc khẩn cấp phải nhận ra ngay.
3. Mỗi vùng một nút chính.
4. Trạng thái luôn có chữ, không chỉ có màu.
5. Cảm ứng ưu tiên bấm trúng hơn gọn.
6. Màu lấy từ `src/tokens.css`.

Không làm: nền màu nhạt phủ cả khối, bo tròn dạng viên thuốc, màu trang trí.

## Ngoại lệ so với R6-3, R6-4
| Mã | Ngoại lệ |
|---|---|
| E1 | Nút SOS, banner SOS mới, nhãn "Khẩn cấp" giữ nền đỏ đặc; vạch mức khẩn cấp rộng 6px |
| E2 | Màn cảm ứng: nút và ô nhập 44px, nút lớn 56px |

## Còn nợ
- Màu trong `MapView.tsx` và vài lớp của trang vẫn là mã hex trực tiếp.
- Chưa có giao diện tối, chưa có trạng thái loading riêng cho nút.
- Vấn đề thao tác (ngoài phạm vi D-02): tải lại trang mất mã sự cố; "Báo sai" bấm một lần; banner chỉ giữ SOS mới nhất; lỗi tải bị bỏ qua; dùng `prompt()` cho mật khẩu.
