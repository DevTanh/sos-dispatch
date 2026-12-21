# BẢN NHẬN XÉT ĐỀ CƯƠNG ĐỒ ÁN TỐT NGHIỆP — BẢN V2

## Vũ Tuấn Anh — 2221050417

**Học phần:** Đồ án tốt nghiệp – Khoa CNTT, Bộ môn CNPM
**Kỳ:** TERM 26K1B
**Ngày nhận xét:** 14/12/2026
**Căn cứ đánh giá:** [Graduation Project Evaluation Criteria](https://github.com/longnhgsvn/graduation-project-evaluation-criteria/blob/main/GraduationProjectEvaluationCriteria.MD) — Mục 1, Mục 2.1 (Lập trình full-stack), Mục 3.1 (thang 0–4), Mục 3.11 (công thức điểm).
**Hồ sơ:** `2221050417_Vu_Tuan_Anh_De_cuong_DATN 202 12 14.docx` (15 trang, 6.169 từ)
**Bản trước:** đề cương ngày 10/12/2026 (nhận xét 58,75%) — đề cương này đã dẫn lại nhận xét đó như biên bản góp ý đầu tiên.

> **Phạm vi:** điểm là **điểm tạm tính ở giai đoạn đề cương**, dựa trên văn bản; chưa phải điểm bảo vệ.

---

## 1. Thông tin đề cương

| Nội dung | Giá trị |
|---|---|
| Họ tên / Mã SV / Lớp | Vũ Tuấn Anh / 2221050417 / CNPM K67C |
| GVHD | **ThS. Ngô Hùng Long** (CNPM) – mã CB 00804-07 |
| Tên đề tài | Xây dựng hệ thống tiếp nhận và xử lý sự cố khẩn cấp dựa trên vị trí thời gian thực |
| Hướng | Lập trình full-stack (Mục 2.1) |
| Công nghệ | Go (REST + WebSocket); PostgreSQL/PostGIS; MediaMTX (WebRTC WHIP/WHEP); coturn STUN/TURN; ReactJS + TypeScript + Tailwind; Goong Map; Docker; VPS + HTTPS |
| Thời gian | 10 tuần, 01/12/2026 – 08/02/2027. Code freeze 20/01/2027. **Mốc GO/NO-GO: 21/12/2026** |

---

## 2. Kết quả đánh giá

| Tiêu chí | Trọng số | Mức | Điểm | Cơ sở chấm |
|---|---|---|---|---|
| **1. Trung thực & tư duy phản biện** | 20% | **4** | 20,00 | Tự tuyên bố là nguyên mẫu, không thay thế 113/114/115 và không dùng cho cấp cứu thật (Mục 4). Có bảng khai báo kế thừa kèm giấy phép, nhật ký AI, ADR nêu rõ **đánh đổi** (thừa nhận Node.js cũng đủ cho quy mô demo, chọn Go vì mục tiêu học tập và đo tải), danh sách hạn chế trung thực, MoSCoW tự cắt phạm vi, bảng rủi ro có phương án B1/B2 và ngày quyết định. |
| **2. Hiểu biết chuyên môn (nghiệp vụ)** | 25% | 3 | 18,75 | Có quy trình as-is/to-be 6 bước, vòng đời vụ việc kèm nhánh ngoại lệ, 3 mức ưu tiên có thời gian mục tiêu, 10 quy tắc nghiệp vụ BR-01…BR-10 xếp Must/Should. **Chưa có khảo sát người dùng/chuyên gia** (chỉ dựa tài liệu công khai và trao đổi với GVHD) nên chưa đạt mức 4. |
| **3. Chất lượng sản phẩm (khả năng đảm bảo)** | 25% | 3 | 18,75 | Bộ chỉ tiêu M1–M7 có ngưỡng định lượng **và phương pháp đo cụ thể** (số mẫu, cách hiệu chỉnh đồng hồ, ma trận thiết bị × mạng), 4 kịch bản demo, phương án dự phòng. **Thiếu:** ngưỡng cho API/GPS (tần suất gửi, p95), kế hoạch kiểm thử tự động/CI. |
| **4. Kỹ năng công cụ** | 15% | 3 | 11,25 | Git phân nhánh + Conventional Commits, Kanban gắn mã yêu cầu, báo cáo tuần 1 trang, biên bản góp ý, REUSE.md, AI_LOG.md, quét bí mật (gitleaks), 3 ADR, MoSCoW. **Thiếu:** CI tự động chạy test. |
| **5. Giao tiếp & thái độ** | 15% | 3 | 11,25 | Cấu trúc tốt, 13 tài liệu tham khảo đúng chỗ, mỗi mục có bảng; tiếp thu nhận xét 10/12 và thể hiện rõ trong bản sửa. Chưa có phần trình bày/bảo vệ để chấm mức 4. |
| **TỔNG** | **100%** |  | **80,00%** | **Tốt. Vượt yêu cầu ở Trung thực – tư duy phản biện; các tiêu chí còn lại vững ở mức 3.** |

**Điều kiện đạt (Mục 3.1):** tổng ≥ 50% ✓; không tiêu chí nào mức 0 ✓; Trung thực mức 4 ✓ (mức 3 là đủ); cả 5 tiêu chí ≥ 2 ✓.

---

## 3. So với bản 10/12/2026

| Hạng mục | Bản 10/12 (58,75%) | Bản 14/12 (80,00%) |
|---|---|---|
| Định vị pháp lý/đạo đức | Chưa có | Có tuyên bố không thay thế 113/114/115 + hiển thị trên giao diện |
| Bảo vệ dữ liệu cá nhân | Nhắc sơ lược | Nguyên tắc đồng ý, tối thiểu hóa, không ghi hình mặc định + **bảng vòng đời dữ liệu 5 loại** |
| Nghiệp vụ điều phối | "Gần như trống" | As-is/to-be, vòng đời vụ việc, P1–P3 có SLA, **BR-01…BR-10** |
| Bảo mật | Thiếu | Bảng 7 hạng mục (token phiên, rate limit 3 lớp, WHIP/WHEP auth, TURN ngắn hạn, khóa Goong tách 2 loại) |
| Chỉ tiêu đo lường | "Đo độ trễ" không ngưỡng | **M1–M7 có ngưỡng + phương pháp đo** + số mẫu |
| Rủi ro & tiến độ | Không có | 6 rủi ro, **GO/NO-GO 21/12**, phương án B1/B2, code freeze, MoSCoW |
| ADR / kế thừa / AI | Không có | 3 ADR + bảng kế thừa có giấy phép + AI_LOG |
| Tài liệu tham khảo | Không có | 13 mục, trích tại vị trí dùng |
| Mức điểm | 3-2-2-2-3 | **4-3-3-3-3** |

Đây là mức tiến bộ lớn nhất trong số các đề cương đã nhận xét: hầu hết điểm yếu đã được xử lý bằng nội dung thật, không phải bằng cách viết dài thêm.

---

## 4. Điểm mạnh

1. **Dám tự giới hạn mình.** Tuyên bố "không thay thế 113/114/115", "không dùng cho cấp cứu thật", và ghi ngay trên giao diện — đúng tinh thần Mục 3.3 và là điều hội đồng sẽ đánh giá cao.
2. **Bảng vòng đời dữ liệu** (mục đích – ai xem – thời hạn – biện pháp) là mức trưởng thành hiếm thấy ở đồ án: có "không ghi lưu video, hủy khi kết thúc phiên", IP lưu dạng băm có muối 30 ngày, dữ liệu thử nghiệm xóa sau bảo vệ.
3. **Quy tắc nghiệp vụ được viết như đặc tả thật**: BR-05 (gộp trùng theo bán kính 100 m / 10 phút, dùng `ST_DWithin`), BR-08 (heartbeat 5 s, báo mất tín hiệu ≤ 10 s), BR-03 (hàng đợi "Chờ đội"). Có phân mức Must/Should — biết cắt phạm vi khi thiếu thời gian.
4. **Chỉ tiêu đo có phương pháp đo kèm theo**, không chỉ có ngưỡng: M1 quay màn hình đối chứng, M2 hiệu chỉnh lệch đồng hồ qua endpoint thời gian, M5 ma trận 4 tổ hợp thiết bị × mạng, và nêu rõ số mẫu ≥ 30. Đây là phần khiến điểm "Chất lượng" và "Tư duy phản biện" tăng mạnh.
5. **ADR có đánh đổi thật** — dám ghi "với quy mô demo khoảng 20 người dùng, Node.js cũng đáp ứng được; chọn Go vì mục tiêu học tập và để đo tải". Đó là tư duy phản biện đúng nghĩa (Mục 3.4.2), không phải biện minh cho lựa chọn.
6. **Quản trị rủi ro bằng mốc thời gian**: GO/NO-GO 21/12 với tiêu chí định lượng rõ (≥ 5 phút, Wi-Fi và 4G, < 3 s), phương án B1 (signaling đơn giản) và B2 (ảnh JPEG mỗi giây) có ước lượng ngày chuyển. Đây là cách xử lý rủi ro tốt nhất có thể ở giai đoạn đề cương.
7. **Tài liệu tham khảo đúng chuẩn kỹ thuật** (RFC 9725 WHIP, RFC 8445/8489/8656, PostGIS docs, Nygard ADR) và trích ngay tại vị trí sử dụng.

---

## 5. Điểm cần bổ sung (theo thứ tự ưu tiên)

| # | Vấn đề | Mức | Cách sửa |
|---|---|---|---|
| **1** | **BR-07 mâu thuẫn với chính Mục 7 về IP.** Mục 7 nêu đúng "IP dùng chung (NAT 4G) có thể chặn nhầm người thật" nên dùng 3 lớp; nhưng BR-07 lại ghi "thiết bị/IP bị tăng điểm vi phạm… từ 3 lần trong 24 giờ thì bị chặn tạm 24 giờ". Với CGNAT, chặn theo IP sẽ chặn cả vùng người vô can, và kẻ xấu có thể khiến người khác bị chặn. | **Nghiêm trọng** | Gắn điểm vi phạm với **device UUID** (và token phiên); IP chỉ là tín hiệu phụ để điều chỉnh hạn mức tần suất, không dùng để chặn. Ghi rõ: chặn tạm theo thiết bị, có nút mở chặn của quản trị viên, ghi log. |
| **2** | **M2 chưa định nghĩa điểm bắt đầu khi có màn hình đồng ý.** Quy trình là: mở trang → đồng ý GPS/camera/mic → bấm SOS. Nếu t0 tính từ lúc bấm SOS thì chỉ số bỏ qua thời gian người dân chờ trên màn hình đồng ý — đó lại là thời gian thật trong tình huống khẩn cấp. | **Nghiêm trọng** | Chốt một trong hai: (a) t0 = lần chạm đầu tiên trên trang (gộp "Đồng ý & gửi SOS" thành một nút, khung đồng ý hiện ngay khi mở trang), hoặc (b) giữ t0 = lúc bấm SOS nhưng ghi rõ trong M2 "không tính thời gian đồng ý" và báo cáo riêng thời gian này. Cách (a) tốt hơn cho cả trải nghiệm lẫn phép đo. |
| **3** | **SLA P1/P2/P3 chưa có điểm đầu–cuối.** "Xác minh ≤ 30 s", "điều động ≤ 60 s" tính từ lúc nào đến lúc nào? Không định nghĩa thì dashboard không biết khi nào báo quá hạn và test case không kiểm được. | Cao | Ghi rõ: *xác minh* = từ lúc SOS được ghi nhận → trực ban gán mức ưu tiên; *điều động* = từ lúc gán ưu tiên → lúc tạo phân công cho đội; *đội nhận* = tới khi đội bấm "Đã nhận". Mỗi mốc lấy từ nhật ký trạng thái. |
| **4** | **Trích dẫn văn bản pháp lý có thể đã lỗi thời.** Đề cương chỉ dẫn Nghị định 13/2023/NĐ-CP [10]. Từ 01/01/2026 đã có Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và nghị định hướng dẫn — cần kiểm tra văn bản nào đang hiệu lực và trích đúng. | Cao | Đối chiếu trên Cổng văn bản Chính phủ; cập nhật [10] (và các nguyên tắc ở mục 4 nếu luật mới yêu cầu khác). Trích dẫn lỗi thời bị xem là "trích dẫn hình thức" (Mục 3.3.3). |
| **5** | **Quản trị viên có thể tự cấp quyền xem video** dù đề ghi "quản trị viên không xem video mặc định". Vì admin quản lý tài khoản/vai trò, quy định "mặc định" không có hiệu lực nếu không có ràng buộc. | Cao | Thêm quy tắc: không ai được tự thay đổi vai trò của mình; thay đổi vai trò/quyền xem phải ghi nhật ký và hiển thị trên dashboard; nếu chỉ một người vận hành thì ghi rõ đây là hạn chế của nguyên mẫu. |
| **6** | **Thiếu yêu cầu phi chức năng cho phần backend và GPS**: chưa nêu tần suất gửi GPS (mấy giây/lần), p95 của API, số vụ mở đồng thời, độ sẵn sàng, kích thước hàng đợi "Chờ đội". M6 chỉ có 20 WebSocket + 3 luồng video. | Trung bình | Thêm 4–5 ngưỡng: GPS 5–10 s/lần; API p95 < 300 ms với 20 phiên; 20 vụ mở đồng thời; không mất bản ghi khi đứt WebSocket (hàng đợi ≤ 60 s). |
| **7** | **Kế hoạch không có kiểm thử tự động/CI** — chỉ có test case + đo M1–M7 thủ công. | Trung bình | Thêm GitHub Actions chạy unit test backend (Go) và lint frontend ở mỗi PR; mục tiêu tối thiểu: test cho máy trạng thái vụ việc và BR-01/03/06/08. |
| **8** | **Chưa có wireframe/mockup trong đề cương** dù kế hoạch tuần 2 (kết thúc hôm nay 14/12) yêu cầu mockup cho 4 nhóm người dùng. | Trung bình | Đính kèm 4 mockup (mobile người báo, mobile đội, desktop trực ban, desktop quản trị) — đây là "sản phẩm trung gian" Mục 3.6.2 yêu cầu. |
| **9** | **Mốc GO/NO-GO 21/12 chỉ còn 7 ngày** trong khi tuần 3 phải: dựng CSDL, nghiên cứu MediaMTX, chạy livestream trên HTTPS qua Wi-Fi và 4G kèm coturn, đo độ trễ, chốt ADR. | Trung bình | Xác nhận ngay hôm nay đã có khung dự án + VPS + chứng chỉ chưa; nếu chưa, dời mốc sang 24–25/12 hoặc thu hẹp tiêu chí GO (chỉ cần 1 luồng 30 giây trên iPhone qua Wi-Fi) để tránh NO-GO giả. |
| **10** | **BR-05 gộp trùng**: "cùng loại, ≤ 100 m, trong 10 phút" chưa nói dùng tâm nào (điểm GPS đầu tiên hay điểm mới nhất) và chưa có mốc tự động khi trực ban không xác nhận. | Thấp | Ghi rõ lấy điểm báo tin gốc làm tâm; sau 2 phút không xác nhận thì hai vụ hiển thị song song, không tự gộp. |
| **11** | **Hình thức**: trang bìa để "ngày   tháng 12 năm 2026" chưa điền ngày; ghi GVHD "GV.ThS. Ngô Hùng Long" — nên thống nhất **"ThS. Ngô Hùng Long"**; còn lỗi gõ ("điện thoại thoại truyền thống") và một số dấu câu trong mục 8. | Thấp | Rà soát trước khi nộp. |

---

## 6. Câu hỏi phản biện gợi ý

1. Kẻ xấu báo tin giả 3 lần từ cùng một thiết bị nhưng IP dùng chung 4G của cả khu phố. Hệ thống chặn ai? BR-07 và Mục 7 đang nói ngược nhau, em chọn cách nào?
2. Người dân mở trang, có một màn hình đồng ý trước khi bật GPS/camera. Thời gian ở màn hình đó có được tính vào M2 không? Nếu không, vì sao lại đo "thời gian từ lúc bấm SOS" mà không đo thời gian người dân thực sự chờ?
3. "Xác minh ≤ 30 giây" của P1: bắt đầu từ lúc nào, kết thúc khi nào? Dashboard dựa vào mốc nào để báo quá hạn?
4. Em dẫn Nghị định 13/2023/NĐ-CP. Từ 01/01/2026 văn bản nào đang hiệu lực? Em đã đọc văn bản đó chưa?
5. Quản trị viên nói "tôi không xem video mặc định" nhưng lại có quyền đổi vai trò. Điều gì ngăn một người tự cấp quyền xem?
6. Mốc GO/NO-GO là 21/12 — còn 7 ngày. Hôm nay em đã có gì: VPS, HTTPS, MediaMTX chạy được chưa? Nếu đến 21/12 mới thấy Safari iOS không phát được thì còn bao nhiêu ngày?
7. GPS gửi bao nhiêu giây một lần? Nếu 30 xe cứu hộ cùng gửi vị trí, hệ thống chịu được bao nhiêu kết nối?
8. Hai vụ tai nạn thật xảy ra cách nhau 80 m trong 5 phút. Hệ thống gợi ý gộp — trực ban không để ý và xác nhận. Hậu quả và cách phòng?

---

## 7. Kết luận

Đề cương **vượt yêu cầu**, đủ điều kiện triển khai ngay. Đây là bản sửa có chất lượng: 15 trang nhưng gần như không có chỗ nào viết cho dài — mỗi bảng đều gắn với một quyết định hoặc một phép đo.

Ba việc cần làm trong 48 giờ tới (trước khi tuần 3 bắt đầu):

1. **Sửa BR-07** cho thống nhất với Mục 7 (chặn theo thiết bị, IP chỉ để điều chỉnh hạn mức) và **định nghĩa mốc t0 của M2** (gộp đồng ý vào một nút là tốt nhất).
2. **Định nghĩa điểm đầu–cuối cho SLA P1/P2/P3** và cập nhật trích dẫn pháp lý [10] theo văn bản đang hiệu lực.
3. **Chốt tiến độ tuần 3**: xác nhận VPS/HTTPS/MediaMTX/coturn đã có chưa; nếu chưa, dời mốc GO/NO-GO hoặc thu hẹp tiêu chí GO để tránh quyết định sai.

Làm ba việc trên, đề cương đạt khoảng **85%** và có nền vững để bảo vệ ở mức tốt.

---

## 8. Phụ lục — Đối chiếu checklist trước bảo vệ (Mục 3.13.E)

| Hạng mục checklist | Trạng thái hiện tại |
|---|---|
| README chạy được trên máy sạch | Chưa có (dự kiến tuần 9–10) |
| Không có key/mật khẩu trong repo | **Đã có biện pháp**: `.env.example`, `.gitignore`, quét gitleaks, tách khóa Goong |
| Có bảng khai báo kế thừa + nhật ký AI | **Đã có bảng kế thừa 7 dòng** (giấy phép + phần dùng + phần tự làm) và quy trình AI_LOG |
| Ma trận truy vết yêu cầu → chức năng → test | Đã có M7 là chỉ tiêu; ma trận cụ thể làm tuần 9 |
| Báo cáo kiểm thử có dữ liệu thật | **Đã có phương pháp đo và số mẫu** cho M1–M7 |
| Demo có kịch bản + phương án dự phòng | **Đã có 4 kịch bản + dự phòng** (video quay sẵn, mạng Wi-Fi riêng, thiết bị dự phòng) |
| Nêu ≥ 3 hạn chế và hướng phát triển | **Đã có 4 hạn chế + 4 hướng phát triển** |
| Giải thích được phần kế thừa / AI / tự làm | **Đã có** |
| Có biên bản góp ý và phản hồi | **Đã có** (nhận xét 10/12 là biên bản đầu tiên) |
| Có bảng tự đánh giá 0–4 kèm bằng chứng | Cam kết làm tuần 9 |

---

*Bản nhận xét lập theo thang mức 0–4 và công thức `Điểm = Trọng số × (Mức/4)` tại Mục 3.11. Điểm số mang tính định hướng cho giai đoạn đề cương; kết quả cuối kỳ đánh giá lại trên sản phẩm thực tế và bằng chứng kèm theo.*
