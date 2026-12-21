# BẢN NHẬN XÉT ĐỀ CƯƠNG ĐỒ ÁN TỐT NGHIỆP

## Vũ Tuấn Anh — 2221050417

**Học phần:** Đồ án tốt nghiệp – Khoa CNTT, Bộ môn CNPM
**Kỳ:** TERM 26K1B
**Ngày nhận xét:** 10/12/2026
**Căn cứ đánh giá:** [Graduation Project Evaluation Criteria – Software Engineering Major](https://github.com/longnhgsvn/graduation-project-evaluation-criteria/blob/main/GraduationProjectEvaluationCriteria.MD) — Mục 1 (5 nhóm tiêu chí), Mục 2.1 (Lập trình full-stack), Mục 3.1 (thang mức 0–4), Mục 3.11 (công thức điểm).
**Hồ sơ:** `2221050417 Vu Tuấn Anh Đề cương DATN 26 12 09 (1).docx`

> **Lưu ý về phạm vi nhận xét:** Đây là nhận xét **ở giai đoạn đề cương**. Theo Mục 3.1, mọi điểm phải gắn với bằng chứng quan sát được; ở giai đoạn này bằng chứng chỉ gồm **văn bản đề cương**. Vì vậy điểm dưới đây là **điểm tạm tính theo mức độ sẵn sàng của đề cương**, không phải điểm bảo vệ. Các tiêu chí phụ thuộc sản phẩm (chất lượng code, kiểm thử, demo, Git, khai báo AI) **chưa thể xác nhận** và cần được đánh giá lại khi có sản phẩm.

---

## 1. Thông tin đề cương

| Nội dung | Giá trị |
|---|---|
| Họ tên / Mã SV | Vũ Tuấn Anh / 2221050417 |
| Lớp | CNPM K67C |
| Điện thoại / Email | 0348193356 / `222105017@humg.edu.vn` — **sai, thiếu chữ số** so với MSSV, cần sửa thành `2221050417@…` |
| GVHD | GV.ThS. Ngô Hùng Long (CNPM) – mã CB 00804-07 |
| Tên đề tài (VI) | Xây dựng hệ thống tiếp nhận và xử lý sự cố khẩn cấp dựa trên vị trí thời gian thực |
| Tên đề tài (EN) | Building a real-time location-based emergency incident reception and processing system |
| Hướng đề tài | Lập trình full-stack (Mục 2.1) |
| Công nghệ | Go (REST + WebSocket); PostgreSQL/PostGIS; Goose migration; MediaMTX (WebRTC WHIP/WHEP); coturn STUN/TURN; ReactJS + TypeScript + Tailwind; Goong Map; Docker Compose; VPS + HTTPS |
| Thời gian | 10 tuần, 01/12/2026 – 08/02/2027 |
| Đối tượng | Người báo tin (ẩn danh), cán bộ trực ban, đội xử lý hiện trường, quản trị viên |

---

## 2. Kết quả đánh giá

| Tiêu chí | Trọng số | Mức (0–4) | Điểm | Nhận xét ngắn |
|---|---|---|---|---|
| **1. Trung thực & tư duy phản biện** | 20% | 3 | 15,00 | Có mục "Phần đồ án thực hiện" và "Phần ngoài phạm vi" tách bạch — chính là **ma trận đóng góp** mà Mục 3.3.6 yêu cầu. Lý giải kỹ thuật có chiều sâu (HTTPS bắt buộc vì trình duyệt chỉ cấp GPS/camera trong secure context; cần STUN/TURN vì NAT của 4G). Thiếu ADR so sánh phương án và nhật ký AI. |
| **2. Hiểu biết chuyên môn (nghiệp vụ)** | 25% | 2 | 12,50 | Hiểu tốt **phía kỹ thuật**, nhưng **phía nghiệp vụ điều phối khẩn cấp gần như trống**: chưa có quy trình as-is, chưa có phân loại ưu tiên, quy tắc chọn đội, SLA, xử lý trùng lặp, báo tin giả. |
| **3. Chất lượng sản phẩm (khả năng đảm bảo)** | 25% | 2 | 12,50 | **Vượt trội so với mặt bằng chung:** đã đặt chỉ số đo được (độ trễ glass-to-glass, thời gian SOS → hiện trên bản đồ, thử iPhone + laptop, Wi-Fi + 4G). Nhưng chưa có ngưỡng mục tiêu; khối lượng kỹ thuật quá lớn cho 10 tuần một người; chưa có phương án dự phòng. |
| **4. Kỹ năng công cụ** | 15% | 2 | 7,50 | Kế hoạch 10 tuần chi tiết, có mốc kỹ thuật hợp lý (tuần 3 dựng thử livestream trước khi làm nghiệp vụ — đúng nguyên tắc giảm rủi ro). Chưa nêu Git, quản lý công việc, công cụ AI và cách kiểm chứng. |
| **5. Giao tiếp & thái độ** | 15% | 3 | 11,25 | Nội dung phong phú, lập luận kỹ thuật mạch lạc, có "Đóng góp về thực tiễn / kỹ thuật" — cấu trúc tốt. Lỗi hình thức: phân cấp heading sai, mục tiêu chưa định lượng, email sai. |
| **TỔNG** | **100%** |  | **58,75%** | **Đạt; nội dung kỹ thuật tốt nhất trong nhóm, nhưng rủi ro tiến độ và thiếu nghiệp vụ/pháp lý là điểm trừ chính.** |

**Điều kiện đạt theo Mục 3.1:** điểm tổng ≥ 50% ✓; không có tiêu chí nào ở mức 0 ✓; **Trung thực học thuật đang ở mức 2** → cần bổ sung bảng khai báo kế thừa + nhật ký AI để đạt mức 3 trước khi bảo vệ. Với đề cương, đây là trạng thái bình thường, nhưng phải đưa vào kế hoạch ngay từ tuần 1.

---

## 3. Điểm mạnh

1. **Phạm vi được hoạch định như một kiến trúc, không phải danh sách tính năng**: 4 phân hệ (người báo tin / backend + media server / điều hành trung tâm / đội xử lý hiện trường), mỗi phân hệ có vai trò và công nghệ riêng. Cách tổ chức này giúp dựng được biểu đồ kiến trúc và phân định đóng góp rõ ràng.
2. **Lý do kỹ thuật có căn cứ, không phải "chọn cho oai"**: HTTPS bắt buộc để trình duyệt cấp quyền GPS/camera; TURN cần thiết vì NAT của 4G; PostGIS vì bài toán là truy vấn không gian; Go vì xử lý đồng thời. Đây là loại lập luận mà Mục 3.4.2 ("vì sao chọn A thay vì B") đánh giá cao — chỉ cần viết thành ADR là đạt mức 3–4.
3. **Có nghiên cứu công nghệ được tách thành hạng mục riêng**: truy vấn không gian, WebRTC/WHIP/WHEP, WebSocket + phát hiện mất kết nối phiên livestream, bảo mật luồng WHIP/WHEP, chống spam theo IP/thiết bị. Đây là "sản phẩm trung gian" đúng nghĩa.
4. **Đã nghĩ tới kiểm thử phi chức năng ngay từ đề cương** (độ trễ, thời gian phản hồi end-to-end, đa thiết bị, đa mạng) — rất ít đề cương làm được điều này.
5. **Ý tưởng "không cần cài app, chỉ cần trình duyệt"** là quyết định thiết kế đúng cho người dùng trong tình huống hoảng loạn và cho chi phí triển khai.
6. **Tách bạch "phần thực hiện" và "phần ngoài phạm vi"** ngay trong đề cương — nền tảng để khai báo kế thừa minh bạch sau này.

---

## 4. Điểm cần bổ sung (theo thứ tự ưu tiên)

| # | Vấn đề | Mức độ | Hành động đề xuất |
|---|---|---|---|
| **1** | **Rủi ro an toàn/pháp lý chưa được xử lý.** Hệ thống nhận tín hiệu khẩn cấp thật, có GPS và livestream của người dân. Cần tuyên bố rõ: **đây là nguyên mẫu nghiên cứu, không thay thế 113/114/115**, không dùng cho tình huống khẩn cấp thật; dữ liệu vị trí/video/âm thanh là dữ liệu cá nhân → phải nêu mục đích, thời hạn lưu, mã hóa, ai được xem, xóa khi nào (Nghị định 13/2023/NĐ-CP). | **Nghiêm trọng** | Thêm mục "Giới hạn trách nhiệm & bảo vệ dữ liệu" ngay trong đề cương. Đây là điểm hội đồng có kinh nghiệm chắc chắn sẽ hỏi, và cũng là điểm cộng về tư duy phản biện. |
| **2** | **Nghiệp vụ điều phối chưa được phân tích.** Toàn bộ đề cương mô tả *phương tiện* (bản đồ, video, WebSocket) mà chưa mô tả *quy trình*: phân loại sự cố theo mức ưu tiên, điều đội theo tiêu chí nào, xử lý khi không có đội, khi hai sự cố cùng lúc, khi người báo hủy, khi báo tin giả, khi livestream mất giữa chừng. | **Nghiêm trọng** | Thêm **bảng quy tắc nghiệp vụ** + biểu đồ as-is/to-be cho trực ban. Nếu không, mức "Hiểu biết chuyên môn" sẽ dừng ở 2 dù kỹ thuật rất tốt — đúng như cảnh báo trong Mục 3.7.1: "chất lượng không đo bằng số tính năng". |
| **3** | **Khối lượng vượt quá 10 tuần một người, không có phương án dự phòng.** Cùng lúc: Go backend + PostGIS + WebSocket + MediaMTX/WHIP/WHEP + coturn + 3 giao diện + Docker + VPS/HTTPS + đo độ trễ. Tuần 3 đã giả định dựng được livestream chạy trên iPhone; nếu WHIP/WHEP trục trặc (rất hay xảy ra với Safari/iOS) thì toàn bộ tiến độ sụp. | Cao | (a) Đặt **mốc quyết định go/no-go ở cuối tuần 3**: nếu livestream chưa chạy được thì chuyển phương án B (gửi chuỗi ảnh JPEG định kỳ qua WebSocket, hoặc WebRTC với signaling đơn giản); (b) cắt bớt phạm vi nếu cần (ví dụ "quản trị viên" chỉ là vai trò cấu hình); (c) thêm 1 tuần đệm. |
| **4** | **Chỉ số đo chưa có ngưỡng mục tiêu.** "Đo độ trễ glass-to-glass" nhưng không nói dưới bao nhiêu là đạt. | Cao | Đặt ngưỡng, ví dụ: glass-to-glass < 1,5 s trong cùng mạng, < 3 s qua 4G; SOS → hiện trên bản đồ < 3 s; livestream khôi phục sau mất mạng < 10 s. Có ngưỡng mới "đo" được, mới đạt mức 3. |
| **5** | **Mô hình bảo mật chưa đầy đủ.** Có xác thực WHIP/WHEP và rate limit, nhưng: người báo tin ẩn danh thì chống lạm dụng bằng gì ngoài IP (IP dùng chung NAT của 4G)? Token phiên livestream sống bao lâu? Ai được xem luồng video của một vụ việc? Key Goong Map để ở đâu để không lộ? | Cao | Bổ sung: token ngắn hạn theo phiên; giới hạn theo thiết bị (fingerprint nhẹ); chính sách "chỉ trực ban đang trực mới xem được luồng"; key bản đồ giới hạn theo domain/referrer, không commit key vào repo. |
| **6** | **Chưa có kế hoạch dữ liệu/kiểm thử thực tế**: không nêu dữ liệu mẫu, số lượng vụ việc mô phỏng, kịch bản demo, ai đóng vai người báo tin. | Trung bình | Thêm kịch bản demo 3–5 phút: 1 vụ cháy (livestream + điều đội), 1 vụ trùng lặp, 1 vụ mất mạng giữa chừng, 1 vụ báo tin giả. Đây cũng là "kịch bản demo" mà Mục 3.9.2 yêu cầu. |
| **7** | **Chưa có ADR và danh mục tài liệu tham khảo** (RFC WebRTC, WHIP/WHEP, PostGIS docs, Goong Map API). | Trung bình | Viết 3 ADR ngắn: Go vs Node; MediaMTX vs tự dựng signaling; PostGIS vs lưu lat/lng dạng số thực. Mỗi ADR 1 trang, có 2 phương án và lý do loại. Thêm mục "Tài liệu tham khảo", trích ngay tại vị trí sử dụng (Mục 3.3.5). |
| **8** | **Chưa có bảng khai báo kế thừa và nhật ký AI** (Mục 3.3.7, 3.3.8, 3.8.1). | Cao | Tạo 2 file từ tuần 1: `REUSE.md` (MediaMTX, coturn, Goong Map, các thư viện React — kèm license, phần dùng, phần sửa) và `AI_LOG.md` (công cụ, ngày, mục đích, prompt chính, cách kiểm chứng). |
| **9** | **Lỗi hình thức/hành chính**: phân cấp heading sai toàn bộ mục 2.1–2.4 (mục tiêu, kết quả mong đợi, phạm vi đều bị đánh cùng cấp `###`, gây rối khi đọc); mục "Mục tiêu chính" chỉ có 1 câu; email sinh viên sai; phần "Đóng góp" chỉ 2 dòng trong khi phần kỹ thuật rất dài → mất cân đối. | Trung bình | Sửa cấu trúc heading theo template (mục lớn cấp 2, mục con cấp 3, gạch đầu dòng không thành heading); sửa email; bổ sung phần đóng góp cho cân đối. |
| **10** | **Kế hoạch vắt qua Tết** (tuần 9–10: 26/01–08/02/2027; Tết Nguyên đán 2027 rơi vào đầu tháng 2). | Thấp | Ghi nhận rủi ro nghỉ Tết và dồn lịch; hoặc kết thúc phần code trước 20/01. |
| **11** | **Không đề cập Git, quản lý công việc, lịch báo cáo tiến độ.** | Trung bình | Ghi rõ: repo, quy ước commit, bảng công việc (GitHub Projects/Jira), lịch họp GVHD hằng tuần (Mục 3.8.2). |

---

## 5. Câu hỏi phản biện gợi ý

1. Hệ thống này khác gì việc người dân gọi 114? Em có tuyên bố rõ đây là nguyên mẫu, không dùng cho cấp cứu thật không?
2. Người báo tin ẩn danh gửi cùng một vụ 10 lần từ 10 máy khác nhau. Hệ thống gộp hay tạo 10 vụ? Xử lý ở đâu — CSDL hay service?
3. Trực ban đang xem livestream của vụ A thì có vụ B khẩn cấp hơn. Luồng ưu tiên hoạt động thế nào?
4. Nếu MediaMTX/WHIP không chạy được trên Safari iOS ở tuần 3, phương án B của em là gì và mất bao nhiêu ngày để chuyển?
5. Đo "glass-to-glass latency" bằng cách nào cho khách quan — quay màn hình rồi đếm frame, hay dùng timestamp đồng bộ?
6. Video hiện trường chứa mặt người, nhà cửa, biển số xe. Lưu ở đâu, bao lâu, ai xóa, và em xin đồng ý của người dân lúc nào?
7. Vì sao chọn Go thay vì Node.js cho backend — với quy mô demo 20 người dùng đồng thời, Go có thực sự cần thiết?

---

## 6. Kết luận

Đề cương **có chất lượng kỹ thuật cao nhất trong nhóm**, thể hiện năng lực công nghệ và tư duy thiết kế tốt.

Hai lỗ hổng cần vá ngay:
1. **Nghiệp vụ điều phối khẩn cấp** — nếu thiếu, sản phẩm chỉ là "bản đồ + livestream" chứ không phải "hệ thống điều phối".
2. **An toàn/pháp lý dữ liệu** — nếu thiếu, đề tài có rủi ro nghiêm trọng về đạo đức và pháp lý.

Kèm theo là **rủi ro tiến độ**: cần mốc go/no-go tuần 3 và phương án B cho livestream **trước khi** bắt tay vào code.

---

## 7. Phụ lục — Đối chiếu checklist trước bảo vệ (Mục 3.13.E)

| Hạng mục checklist | Trạng thái hiện tại |
|---|---|
| README chạy được trên máy sạch | Chưa có (sẽ có) |
| Không có key/mật khẩu trong repo | **Rủi ro** — key Goong Map chưa có chính sách |
| Có bảng khai báo kế thừa + nhật ký AI | **Chưa** (dù đã phân định phần thực hiện/ngoài phạm vi — nền tảng tốt) |
| Ma trận truy vết yêu cầu → chức năng → test | **Chưa** |
| Báo cáo kiểm thử có dữ liệu thật | Có kế hoạch đo, **chưa có ngưỡng** |
| Demo có kịch bản + phương án dự phòng | **Chưa nêu** (rủi ro cao với WebRTC) |
| Nêu ≥ 3 hạn chế và hướng phát triển | **Chưa** |
| Giải thích được phần kế thừa / AI / tự làm | Có phân định phạm vi, chưa khai báo nguồn |
| Có biên bản góp ý và phản hồi | Chưa |
| Có bảng tự đánh giá 0–4 kèm bằng chứng | **Chưa** |

---

*Bản nhận xét lập theo thang mức 0–4 và công thức `Điểm = Trọng số × (Mức/4)` tại Mục 3.11 của bộ tiêu chí. Điểm số mang tính định hướng cho giai đoạn đề cương; kết quả cuối kỳ phải được đánh giá lại trên sản phẩm thực tế và bằng chứng kèm theo.*
