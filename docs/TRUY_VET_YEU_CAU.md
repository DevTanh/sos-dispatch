# Ma trận truy vết: yêu cầu → mã nguồn → kiểm thử

Mã yêu cầu lấy từ Bảng 2-4 (chức năng) và Bảng 2-5 (phi chức năng) của báo cáo. “E2E” là các bước trong `e2e/e2e.py`.

> **Phạm vi kiểm chứng (cập nhật 21/12/2026):** mạng 4G và TURN/NAT **chưa được kiểm chứng**; xem [THAY_DOI_PHAM_VI.md](THAY_DOI_PHAM_VI.md) và [go-no-go/README.md](go-no-go/README.md).

| Mã | Yêu cầu | Mã nguồn chính | Kiểm thử |
|---|---|---|---|
| FR01 | Gửi SOS ẩn danh kèm GPS | `httpapi.createIncident`, `service.CreateIncident`, `ReporterPage.tsx` | E2E: bấm SOS → mã sự cố; lấy GPS ±15 m |
| FR02 | Tên, SĐT tùy chọn | `service.CreateIncident` (validate), `ReporterPage.tsx` | E2E: tên “Nguyễn Văn An” hiện ở điều hành |
| FR03 | Giới hạn tần suất theo IP/thiết bị | `limiter.Limiter`, `service.CreateIncident` | E2E: 429 sau 3 lần/10 phút |
| FR04 | Phát video/âm thanh (WHIP) | `lib/webrtc.ts: whipPublish`, `deploy/mediamtx.yml` | E2E: “Người báo tin phát video (WHIP)”; thực tế: iPhone 11 Pro Max/iOS 18.3 Safari, Wi-Fi, 21/12/2026 (`go-no-go/`) |
| FR05 | Xem trạng thái sự cố đã báo | `service.Track`, `ReporterPage.tsx` | E2E: người báo thấy “Đã xác minh”, “Đã đóng” |
| FR06 | Đăng nhập, phân quyền JWT/RBAC | `auth`, `httpapi.require`, `AuthProvider` | E2E: 401/403, chặn `/ops/users` với trực ban |
| FR07 | Cảnh báo SOS thời gian thực trên bản đồ | `hub`, `httpapi.ws`, `useOps.ts`, `MapPage.tsx` | E2E: cảnh báo sau ~0,2 s |
| FR08 | Xem/lọc danh sách sự cố | `store.ListIncidents`, `IncidentsPage` | E2E (gián tiếp) |
| FR09 | Xem video trực tiếp (WHEP) | `VideoPlayer.tsx`, `service.StreamToken`, `httpapi.mediaAuth` | E2E: video có hình, `currentTime` tăng; thực tế: dashboard hiện video từ iPhone (21/12/2026) |
| FR10 | Xác minh/phân loại/báo sai | `service.Verify`, `service.FalseAlarm` | E2E: xác minh; (báo sai: kiểm tra thủ công) |
| FR11 | Gợi ý đội gần nhất (ST_DWithin, KNN) | `store.NearbyTeams` | E2E: 3 đội gợi ý, sắp theo khoảng cách |
| FR12 | Điều động một/nhiều đội | `service.Dispatch` (giao dịch + khóa hàng) | E2E: điều động; đội nhận nhiệm vụ |
| FR13 | Theo dõi tiến độ, đóng sự cố | `service.Close`, `MapPage.tsx` | E2E: đóng sau khi đội hoàn thành |
| FR14 | Nhận/từ chối nhiệm vụ | `service.UpdateAssignment`, `TeamApp.tsx` | E2E: nhận; (từ chối: kiểm tra thủ công) |
| FR15 | Cập nhật tiến độ 5 bước + ghi chú | `model.AssignmentNext`, `TeamApp.tsx` | E2E: toàn bộ chuỗi trạng thái |
| FR16 | Chia sẻ vị trí đội | `httpapi.ws` (`team.location`), `service.UpdateTeamLocation` | E2E: đội hiện trên bản đồ (qua giả lập) |
| FR17 | Quản lý tài khoản | `httpapi.createUser/updateUser`, `UsersPage` | E2E: tạo tài khoản, từ chối mật khẩu ngắn |
| FR18 | Quản lý đội | `httpapi.createTeam/updateTeam`, `TeamsPage` | E2E: tạo đội |
| FR19 | Quản lý loại sự cố | `httpapi.createType/updateType`, `TypesPage` | E2E: tạo loại |
| FR20 | Nhật ký điều phối | `store.AddLog` trong mọi giao dịch, `LogsPage` | E2E: ≥ 8 dòng nhật ký |
| FR21 | Menu theo vai trò | `OpsLayout.tsx` (`MENU.roles`) | E2E: trực ban không thấy mục quản trị |
| NFR01 | SOS → cảnh báo nhanh | WebSocket hub | Đo: ~0,18–0,19 s (localhost). Wi-Fi nội bộ qua tunnel (21/12): quan sát gần như tức thời, **chưa đo bằng số**. Đo trên VPS/4G: ngoài phạm vi, xem TĐPV-01 |
| NFR02 | Video độ trễ thấp | MediaMTX WebRTC | **Chưa đo** glass-to-glass. Quan sát 21/12: khoảng 3 s từ lúc cấp quyền camera đến khi dashboard có hình (ước lượng bằng mắt, gồm thời gian dựng kết nối) |
| NFR03 | Tin cậy, phát hiện mất kết nối | `useEvents` (tự nối lại), `RunTeamMonitor`, `media.Run` | Đội ngoại tuyến sau 30 s; luồng đứt → `stream.ended`. TURN: đã cấu hình, **chưa kiểm chứng** |
| NFR04 | Bảo mật | HTTPS (Caddy), JWT, token WHIP/WHEP theo sự cố, truy vấn tham số hóa | E2E: 401/403; token sai path/hành động → 401 |
| NFR05 | ≤ 2 thao tác để gửi SOS | `ReporterPage.tsx` | E2E: mở trang → bấm SOS |
| NFR06 | Tương thích trình duyệt | — | iPhone Safari (iPhone 11 Pro Max, iOS 18.3) qua HTTPS, Wi-Fi: **chạy được** (21/12/2026). Mạng 4G: ngoài phạm vi. Chrome/Android di động: chưa thử |
| NFR07 | Bảo trì | Phân tầng handler/service/store, Goose, Docker Compose | — |
| NFR08 | Riêng tư | Dữ liệu tùy chọn; xem `docs/BAO_MAT_VA_RIENG_TU.md` | — |

## Quy tắc nghiệp vụ đã cài đặt (bổ sung theo nhận xét đề cương)
- Tin báo trong bán kính **50 m** và **15 phút** so với sự cố còn mở → gắn cờ *nghi trùng* (`incidents.duplicate_of`).
- Mức ưu tiên 1–3, mặc định theo loại sự cố, trực ban chỉnh khi xác minh; danh sách sắp theo ưu tiên.
- Chỉ điều động đội **sẵn sàng + trực tuyến + chưa bận**; kiểm tra trong giao dịch có khóa hàng (`FOR UPDATE`) nên hai trực ban không giao trùng một đội.
- Tất cả đội từ chối → sự cố quay về *Đã xác minh*.
- Chỉ đóng sự cố khi **không còn đội chưa hoàn thành** và có ít nhất một đội hoàn thành.
- Đội mất kết nối quá 30 s (`HEARTBEAT_TIMEOUT_SEC`) → *ngoại tuyến*, không được gợi ý.
