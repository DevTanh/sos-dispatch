# ĐÁNH GIÁ TRIỂN KHAI ĐỒ ÁN TỐT NGHIỆP (GIỮA KỲ)

## Vũ Tuấn Anh — 2221050417 — https://github.com/DevTanh/sos-dispatch

**Học phần:** Đồ án tốt nghiệp – Khoa CNTT, Bộ môn CNPM
**Kỳ:** TERM 26K1B
**Ngày đánh giá:** 18/12/2026
**Căn cứ:** [Graduation Project Evaluation Criteria](https://github.com/longnhgsvn/graduation-project-evaluation-criteria/blob/main/GraduationProjectEvaluationCriteria.MD) — Mục 1, Mục 2.1 (Lập trình full-stack), Mục 3.1 (thang 0–4), Mục 3.11 (công thức điểm).

> **Phạm vi:** đây là đánh giá **triển khai giữa kỳ** trên bằng chứng trong kho mã (mã nguồn, commit, tài liệu, kịch bản kiểm thử), không phải điểm bảo vệ. Mốc GO/NO-GO của đề cương là **21/12/2026** — cách ngày đánh giá 3 ngày.

**Trạng thái kho (quan sát ngày 18/12/2026):**

| Mục | Giá trị |
|---|---|
| Tạo kho / lần đẩy cuối | 16/12/2026 10:40 (giờ VN) / 17/12/2026 22:29 (giờ VN) |
| Nhánh | `dev` (mặc định, HEAD `dc62320`), `main` (cùng commit với dev), `feature/ui-redesign` (`54559d1`, chưa gộp) |
| Commit | 9 commit trên `dev` (cùng ngày 16/12) + 3 commit trên `feature/ui-redesign` (16–17/12) |
| Quy mô mã | Go ~2.650 dòng (11 tệp); React/TS ~1.310 dòng; SQL 98 dòng; e2e 156 dòng; tài liệu .md 138 dòng |
| Kiểm thử | 1 kịch bản E2E Playwright (31 kiểm tra); **0 tệp `_test.go`**; **không có CI** (`.github` chưa có) |
| Issue / PR | **0 issue, 0 pull request** |

---

## 1. Bằng chứng đã kiểm tra

| Hạng mục | Bằng chứng trong kho |
|---|---|
| Backend Go | `backend/internal/{httpapi,service,store,model,auth,hub,limiter,media}`, `cmd/server`, `cmd/simteams`; phân tách handler → service → store rõ ràng |
| CSDL PostGIS | `backend/migrations/00001_init.sql`: sáu bảng, ràng buộc `CHECK`, chỉ mục GIST cho `location`, `UNIQUE(incident_id, team_id)`, lịch sử `incident_logs` |
| Nghiệp vụ đã cài | Gộp trùng 50 m/15 phút (`FindOpenNearby`), ưu tiên P1–P3, điều động có khóa hàng `FOR UPDATE OF t` trong giao dịch, từ chối của tất cả đội → quay về *Đã xác minh*, chỉ đóng khi có ≥ 1 đội hoàn thành và không còn đội chưa xong, đội ngoại tuyến sau 30 s, ghi nhật ký mọi chuyển trạng thái |
| Bảo mật | PBKDF2-HMAC-SHA256 210.000 vòng; JWT HS256 12 h; token media ngắn hạn theo **từng sự cố + hành động** (publish/read); MediaMTX xác thực qua backend (`/internal/media/auth`); Caddy không lộ `/internal/*`; giới hạn tần suất IP + thiết bị (3 lần/10 phút); giới hạn đăng nhập sai; SQL tham số hóa; `TRUST_PROXY` sau Caddy |
| Hạ tầng | `docker-compose.yml` 6 dịch vụ (db, migrate, backend, mediamtx, coturn, web/Caddy) kèm healthcheck; Dockerfile đa tầng, chạy bằng user không phải root; Caddy tự HTTPS, 3 cổng vai trò (điều hành / người báo tin / đội) |
| Frontend | React + TypeScript + Tailwind: `ReporterPage` (GPS theo dõi liên tục, WHIP, theo dõi trạng thái), `TeamApp`, `ops/{MapPage,Pages,OpsLayout}`; Goong Map; `VideoPlayer` (WHEP) |
| Kiểm thử E2E | `e2e/e2e.py` 31 kiểm tra: cảnh báo "nguyên mẫu", GPS kèm sai số, SOS ẩn danh, cảnh báo WebSocket (~0,2 s), WHIP phát, WHEP xem có khung hình, xác minh, gợi ý đội PostGIS, điều động, đội nhận và cập nhật tiến độ, đóng sự cố, ≥ 8 dòng nhật ký, menu theo vai trò, chặn truy cập `/ops/users` (401/403), rate limit 429, CRUD quản trị |
| Tài liệu | `README.md`, `REUSE.md` (8 thành phần kèm giấy phép), `docs/TRUY_VET_YEU_CAU.md` (21 FR + 8 NFR → mã nguồn → kiểm thử, ghi rõ mục "Chưa đo/Chưa thử"), `docs/BAO_MAT_VA_RIENG_TU.md`, `docs/adr/README.md`, `docs/feedback/README.md`, `docs/de-cuong/…docx` |
| Nhánh giao diện | `feature/ui-redesign`: thiết kế lại UI + 4 ảnh chụp `docs/screenshots/*.png` (chưa gộp vào `dev`) |

Những mục **có trong kế hoạch nhưng chưa có bằng chứng trong kho**: ADR (cả 3 đều ghi "_chưa viết_"), `AI_LOG.md` (chỉ có dòng mẫu "_điền_"), biên bản góp ý (README ghi "_bổ sung file_"), issue/PR, số đo M1–M7, cấu hình gitleaks, kiểm thử đơn vị, CI.

---

## 2. Kết quả đánh giá (thang 0–4, Mục 3.11)

| Tiêu chí | Trọng số | Mức | Điểm | Căn cứ chấm |
|---|---|---|---|---|
| **1. Trung thực & tư duy phản biện** | 20% | 2 | 10,00 | Ma trận truy vết và tài liệu bảo mật **trung thực** (tự ghi rõ mục chưa đo, chưa thử; nêu hạn chế CGNAT; liệt kê việc còn phải làm). `REUSE.md` có bảng giấy phép. **Nhưng:** `AI_LOG.md` trống, 3 ADR chưa viết, biên bản góp ý chưa đính tệp — trong khi kho có ~3.950 dòng mã và cấu hình hình thành trong 1–2 ngày. Theo Mục 3.3.8, 100% phần có hỗ trợ của AI phải được khai báo; để trống là thiếu sót về khai báo, chưa nói lên điều gì về nguồn gốc mã. |
| **2. Hiểu biết chuyên môn (nghiệp vụ)** | 25% | 3 | 18,75 | Quy tắc nghiệp vụ được **cài đặt đúng và có lý do**: gộp trùng theo bán kính/thời gian bằng PostGIS, điều động có khóa hàng chống giao trùng đội, quy tắc "tất cả từ chối → quay lại Đã xác minh", điều kiện đóng sự cố, phát hiện đội ngoại tuyến 30 s. Vòng đời trạng thái và ngoại lệ khớp với đề cương v2. **Chưa có phản hồi/kiểm chứng từ người dùng hoặc chuyên gia** nên chưa đạt mức 4. |
| **3. Chất lượng sản phẩm** | 25% | 3 | 18,75 | Kiến trúc phân lớp rõ (httpapi → service → store), giao dịch đúng chỗ, ràng buộc toàn vẹn ở CSDL, bảo mật cơ bản đủ (băm mật khẩu mạnh, RBAC kiểm ở backend, token media theo sự cố, rate limit, HTTPS). E2E bao phủ 21 yêu cầu chức năng và các ca biên (429, 401/403, mật khẩu ngắn). **Chưa đạt mức 4:** không có kiểm thử đơn vị/tích hợp, không có CI, không có đo độ phủ; `SEED_DEMO` mặc định `true` trong `docker-compose.yml` (tạo tài khoản demo mật khẩu yếu nếu quên đặt biến); README còn đoạn lỗi thời ("Đang bổ sung docker-compose.yml…"). |
| **4. Kỹ năng công cụ** | 15% | 2 | 7,50 | Có Git phân nhánh (`main`/`dev`/`feature/*`), Conventional Commits, Docker Compose, Dockerfile đa tầng, MediaMTX/coturn/Caddy cấu hình tốt. **Thiếu:** 0 issue/0 PR (dù README nói "gộp bằng Pull Request" và có nhắc một issue không tồn tại), không có bảng Kanban, `AI_LOG` trống, ADR trống, lịch sử commit dồn trong một ngày (chưa có bằng chứng tiến độ theo tuần), chưa có CI. |
| **5. Giao tiếp & thái độ** | 15% | 3 | 11,25 | README rõ ràng, có cảnh báo phạm vi; tài liệu truy vết và bảo mật viết tốt, có ích cho người đọc; ảnh chụp giao diện; kịch bản E2E đóng vai trò kịch bản demo có kiểm chứng. **Yếu:** README lỗi thời ở mục "Chạy thử", biên bản góp ý chưa có, ảnh chụp mới nằm trên nhánh chưa gộp, chưa có video demo. |
| **TỔNG** | **100%** |  | **66,25%** | **Đạt – Khá. Kỹ thuật vững hơn phần vận hành dự án** |

**Điều kiện đạt (Mục 3.1):** tổng 66,25% ≥ 50% ✓; không tiêu chí nào mức 0 ✓; **Trung thực hiện ở mức 2** → theo quy định phải khắc phục và đánh giá lại trước bảo vệ (điền AI_LOG, ADR, biên bản — có thể hoàn tất trong 1–2 ngày).

---

## 3. So với đề cương v2 (14/12/2026 — 80,00%)

| Tiêu chí | Đề cương v2 | Triển khai 18/12 | Ghi chú |
|---|---|---|---|
| Trung thực & tư duy phản biện | 4 | 2 | Đề cương cam kết ADR + AI_LOG + biên bản — chưa có trong kho |
| Hiểu biết chuyên môn | 4 | 3 | Nghiệp vụ đã cài đúng; chưa có phản hồi người dùng |
| Chất lượng sản phẩm | 3 | 3 | Đã thành sản phẩm chạy được; thiếu test đơn vị, CI |
| Kỹ năng công cụ | 3 | 2 | Chưa có issue/PR, AI log, ADR; commit một ngày |
| Giao tiếp & thái độ | 3 | 3 | Tài liệu tốt; README lỗi thời, thiếu biên bản |

Điểm giảm chủ yếu vì **các hồ sơ đã cam kết trong đề cương chưa được tạo**, không phải vì chất lượng kỹ thuật kém. Bù lại, phần kỹ thuật vượt mức đề cương: một hệ thống chạy được, có E2E kiểm chứng.

---

## 4. Điểm mạnh

1. **Hệ thống chạy thật, không phải khung sườn.** Backend Go ~2.650 dòng, frontend ~1.310 dòng, 6 dịch vụ Docker chạy cùng nhau — vượt xa mức "prototype giả lập".
2. **Nghiệp vụ điều phối được cài đúng tầng.** Khóa hàng `FOR UPDATE OF t` khi điều động, kiểm tra trạng thái trong cùng giao dịch → hai trực ban không giao trùng một đội; kiểm tra điều kiện đóng sự cố; quy tắc gộp trùng bằng `ST_DWithin`. Đây là phần khó nhất và làm đúng.
3. **Bảo mật có chiều sâu thực tế**: token media gắn từng sự cố + hành động, MediaMTX gọi ngược backend xác thực, Caddy che `/internal/*`, PBKDF2 210.000 vòng, rate limit hai lớp IP + thiết bị, giới hạn đăng nhập sai, SQL tham số hóa.
4. **Kịch bản E2E nghiêm túc**: 31 kiểm tra đi từ bấm SOS đến đóng sự cố, có đo thời gian cảnh báo (~0,2 s), kiểm tra video có khung hình thực (`videoWidth > 0`, `currentTime` tăng), chặn truy cập trái quyền, 429 khi spam.
5. **Tài liệu trung thực và có kỷ luật**: `docs/TRUY_VET_YEU_CAU.md` ánh xạ 21 FR + 8 NFR tới hàm nguồn và bước kiểm thử, tự đánh dấu "Chưa đo/Chưa thử"; `docs/BAO_MAT_VA_RIENG_TU.md` nêu rõ hạn chế CGNAT và việc còn phải làm.
6. **Hạ tầng triển khai chuẩn**: Caddy tự HTTPS, 3 cổng theo vai trò, Dockerfile đa tầng chạy user không root, healthcheck CSDL, retry migration.

---

## 5. Khoảng trống cần xử lý (theo thứ tự ưu tiên)

| # | Vấn đề | Mức | Hành động |
|---|---|---|---|
| **1** | **Mốc GO/NO-GO 21/12 chưa có bằng chứng đạt.** Tiêu chí trong đề cương: iPhone Safari phát liên tục ≥ 5 phút lên MediaMTX qua HTTPS (Wi-Fi và 4G) và dashboard xem < 3 s. Hiện E2E chạy trên Chromium + localhost + HTTP, chưa có TURN/4G/HTTPS thật, chưa thử Safari iOS. Còn **3 ngày**. | **Nghiêm trọng** | Chạy đúng kịch bản GO/NO-GO trên VPS có tên miền + HTTPS: iPhone Safari → WHIP, dashboard xem WHEP, ghi lại thời lượng, ảnh/video, thời điểm, mạng; lưu vào `docs/` và gắn vào báo cáo. Nếu không đạt, kích hoạt phương án B1/B2 đã định trước. |
| **2** | **`AI_LOG.md` trống.** Kho có gần 4.000 dòng mã/cấu hình hoàn tất trong 1–2 ngày; đề cương cam kết ghi từng lần dùng AI (ngày, công cụ, mục đích, prompt chính, phần dùng, cách kiểm chứng). Theo Mục 3.3.8 phải khai báo 100%. | **Nghiêm trọng** | Điền nhật ký trung thực theo thực tế (nếu có dùng AI: liệt kê các phần đã sinh, đã sửa, đã kiểm chứng bằng E2E; nếu không dùng: ghi rõ "không sử dụng AI" kèm ngày). Đây là việc 30–60 phút nhưng ảnh hưởng trực tiếp tiêu chí Trung thực. |
| **3** | **3 ADR đều ghi "_chưa viết_"** dù đã là tuần 4 và các quyết định (Go vs Node, MediaMTX vs tự dựng SFU, PostGIS vs lat/lng) đã được hiện thực hóa trong mã. | Cao | Viết 3 ADR (mỗi bản ~1 trang: bối cảnh, phương án, quyết định, hệ quả/đánh đổi) và gắn mã nguồn tương ứng. |
| **4** | **Không có kiểm thử đơn vị / tích hợp, không có CI.** Mục 3.7.2 yêu cầu "100% luồng quan trọng có test; test biên; test hồi quy". Hiện chỉ có 1 kịch bản E2E thủ công trên máy sinh viên. | Cao | Thêm `go test` cho `service` (quy tắc gộp trùng, điều kiện đóng sự cố, giới hạn tần suất, state machine nhiệm vụ) và một workflow GitHub Actions chạy `go test ./...` + `go vet` + `npm run build`. |
| **5** | **`SEED_DEMO` mặc định `true` trong `docker-compose.yml`** (`${SEED_DEMO:-true}`) tạo tài khoản `admin/truc1/doi1` với mật khẩu yếu. Nếu triển khai VPS mà quên đặt biến, hệ thống công khai tài khoản mặc định. | Cao | Đổi mặc định thành `false` trong compose (giữ `.env.example` hướng dẫn bật khi demo), thêm bước kiểm tra khi khởi động nếu phát hiện mật khẩu yếu. |
| **6** | **Không có issue/PR; commit dồn một ngày; nhánh `feature/ui-redesign` chưa gộp.** 0 issue, 0 PR dù README nói "gộp bằng Pull Request" và nhắc tới một issue không tồn tại. | Trung bình | Tạo bảng Kanban thật (GitHub Projects) với các thẻ theo tuần; làm việc qua PR cho các thay đổi tiếp theo; gộp nhánh UI sau khi review; sửa README (bỏ đoạn lỗi thời "Đang bổ sung docker-compose…", trỏ đúng issue). |
| **7** | **Biên bản góp ý chưa có tệp** (chỉ có 2 dòng liệt kê 10/12 và 14/12). | Trung bình | Đưa 2 bản nhận xét vào `docs/feedback/` kèm bảng "đã sửa gì – ở commit nào – hoặc lý do chưa sửa". |
| **8** | **Chưa đo các chỉ tiêu M1–M7 ngoài localhost.** NFR01 chỉ có số ~0,18–0,19 s trên localhost; NFR02 (glass-to-glass) "chưa đo"; NFR06 (Safari iPhone) "chưa thử"; M6 (k6 ≥ 20 WebSocket + 3 luồng video) chưa chạy. | Trung bình | Chạy theo phương pháp đo đã mô tả trong đề cương (quay màn hình đối chứng, ≥ 30 mẫu, hiệu chỉnh đồng hồ), ghi bảng kết quả trung vị/p95 vào báo cáo. |
| **9** | **Việc còn thiếu theo `docs/BAO_MAT_VA_RIENG_TU.md`**: chưa có hộp thoại đồng ý trước khi bật camera (mới dựa vào prompt trình duyệt + thông báo trên trang), chưa có tác vụ xóa dữ liệu định kỳ, chưa giới hạn khóa Goong theo tên miền. | Trung bình | Bổ sung màn hình đồng ý một bước (kèm ghi nhận đã đồng ý), job xóa/ẩn danh bản ghi quá 90 ngày, tài liệu hóa giới hạn khóa Goong. |
| **10** | **Không có `LICENSE` và chưa có cấu hình gitleaks** dù README khẳng định "quét bằng gitleaks". | Thấp | Thêm giấy phép (nếu muốn công khai), `gitleaks` action/pre-commit; ghi rõ kho là công khai và dữ liệu trong repo không chứa thông tin cá nhân. |
| **11** | **Chất lượng mã / vận hành**: CSDL chưa có script seed tách riêng khỏi `SEED_DEMO`; `simteams` (giả lập đội) là mã phục vụ thử nghiệm nên tách rõ khỏi bản triển khai; phụ thuộc `/opt/mtx` trong `run_e2e.sh` khó chạy lại trên máy khác. | Thấp | Đóng gói E2E bằng Docker Compose profile riêng (`--profile e2e`) để chạy được trên máy sạch. |

---

## 6. Đối chiếu cam kết trong đề cương v2 với thực tế

| Cam kết | Trạng thái 18/12 | Ghi chú |
|---|---|---|
| M1–M4 (độ trễ, phục hồi, phát hiện mất tín hiệu) | Chưa đo | Chỉ có cảnh báo WebSocket ~0,18–0,19 s trên localhost |
| M5 (iPhone Safari + Chrome, Wi-Fi + 4G) | Chưa thử | NFR06 "Chưa thử iPhone/Safari" |
| M6 (≥ 20 WebSocket, ≥ 3 luồng video) | Chưa chạy | Chưa có kết quả k6 |
| M7 (100% quy tắc Must có test case) | Đạt một phần | Ma trận truy vết 100% FR; một số mục ghi "kiểm tra thủ công" |
| Mốc GO/NO-GO 21/12 | **Chưa có bằng chứng** | Còn 3 ngày |
| 3 ADR xong trước tuần 4 | Chưa viết | 3 mục "_chưa viết_" |
| `AI_LOG.md`, `REUSE.md` từ tuần 1 | REUSE đạt; AI_LOG trống | — |
| Kanban GitHub Projects, gộp bằng PR | Chưa có | 0 issue, 0 PR |
| Biên bản góp ý + phản hồi | Chưa đính tệp | Mới có 2 dòng liệt kê |
| Mã nguồn Go + React + PostGIS + MediaMTX + coturn + Docker + HTTPS | **Đạt** | Vượt kỳ vọng đề cương |

---

## 7. Việc cần làm ngay

**Trong 3 ngày tới (trước 21/12 — mốc GO/NO-GO):**
1. Chạy bài kiểm tra GO/NO-GO trên VPS thật (HTTPS + tên miền + TURN): iPhone Safari phát ≥ 5 phút, dashboard xem < 3 s, có ảnh/video và số liệu đo. Nếu không đạt → chuyển phương án B1/B2.
2. Điền `AI_LOG.md` trung thực và viết 3 ADR (mất khoảng nửa ngày).
3. Sửa `SEED_DEMO` mặc định thành `false`; cập nhật README (bỏ đoạn "Đang bổ sung docker-compose.yml", trỏ đúng tài liệu).

**Trong 1–2 tuần tới:**
4. Thêm `go test` cho tầng `service` + workflow GitHub Actions chạy test/build.
5. Tạo bảng Kanban thật, đưa các thay đổi tiếp theo qua Pull Request, gộp nhánh `feature/ui-redesign`.
6. Đưa biên bản góp ý 10/12 và 14/12 kèm bảng phản hồi vào `docs/feedback/`.
7. Bổ sung hộp thoại đồng ý, tác vụ xóa dữ liệu quá hạn, tài liệu giới hạn khóa Goong.

---

## 8. Kết luận

Đây là **phần triển khai có chất lượng kỹ thuật tốt nhất trong số các đồ án đã xem**: hệ thống chạy được thật, nghiệp vụ điều phối khó được cài đúng, bảo mật và hạ tầng triển khai nghiêm túc, có kịch bản E2E kiểm chứng 21 yêu cầu chức năng và tài liệu truy vết trung thực.

Điểm 66,25% phản ánh **khoảng cách giữa phần mã và phần hồ sơ vận hành dự án** (AI log, ADR, biên bản, issue/PR, CI, số đo thực tế) — tất cả đều là việc đã cam kết trong đề cương và có thể hoàn tất nhanh. Nếu hoàn tất các mục 1–3 và 5 trong mục 7, điểm sẽ trở lại khoảng **75%**; hoàn tất thêm test + CI + đo M1–M7 trên VPS/4G/Safari thì có thể đạt **85% trở lên**.

---

*Bản đánh giá lập theo thang mức 0–4 và công thức `Điểm = Trọng số × (Mức/4)` tại Mục 3.11; mọi nhận định đều dẫn chiếu tệp/commit quan sát được trong kho `DevTanh/sos-dispatch` ngày 18/12/2026.*
