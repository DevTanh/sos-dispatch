# Nhật ký sử dụng AI

Tôi sử dụng AI như một công cụ hỗ trợ tham khảo, trao đổi ý tưởng và xử lý một số phần việc trong quá trình phát triển dự án. AI có thể đề xuất hoặc tạo bản nháp; tôi xem xét kết quả, quyết định nội dung phù hợp, tích hợp vào dự án và kiểm tra lại trước khi sử dụng. AI không thay tôi xác định mục tiêu của đề tài hay đánh giá kết quả thử nghiệm thực tế.

Các nội dung dưới đây ghi lại những phần đã được thực hiện cùng Claude theo lịch sử làm việc hiện có. Thời điểm ở dòng đầu là ước tính. Tôi cần rà soát lại từng mục, bổ sung những lần sử dụng AI khác (nếu có) và điều chỉnh phần mô tả vai trò của mình sao cho đúng thực tế.

| Thời gian | Công cụ | Nội dung tôi thực hiện | AI hỗ trợ | Cách kiểm tra |
|---|---|---|---|---|
| Khoảng 16/12/2026 | Claude | Đưa ra yêu cầu và định hướng ban đầu cho repository; xem xét cấu trúc được đề xuất và kiểm tra các thay đổi trong dự án. | Phân tích mã nguồn, đề xuất cấu trúc thư mục và tạo một số tệp khởi đầu như README, `.gitignore`, `.env.example`, REUSE, AI_LOG, ADR, feedback và scripts. | Đọc lại các tệp, xem lịch sử bằng `git log`, build và chạy thử trên các nhánh `main`, `dev`, `feature/ui-redesign`. |
| Khoảng 16/12/2026 | Claude | Nêu các vấn đề về giao diện và yêu cầu điều chỉnh; xem xét kết quả, đối chiếu với luồng sử dụng và kiểm tra build/E2E. | Đề xuất hướng thiết kế giao diện và hỗ trợ triển khai phần lớn thay đổi giao diện trong `frontend/src`, `tailwind.config.js`, `index.css` và `main.tsx` trên nhánh `feature/ui-redesign`. | Chạy `npm run build`, đối chiếu `data-testid` với `e2e.py`, kiểm tra trực quan và chạy thử trên các nhánh liên quan. |
| 21/12/2026 | Claude | Cung cấp bối cảnh thay đổi phạm vi đề tài; rà soát tài liệu và đối chiếu các mô tả với kết quả thử nghiệm thực tế. | Hỗ trợ biên tập tài liệu về thay đổi phạm vi (bỏ 4G), ma trận truy vết, README và báo cáo GO/NO-GO. | Đối chiếu nhận định với lần thử nghiệm trên iPhone và ảnh minh chứng trong `docs/go-no-go/evidence/`. |

> Nhật ký này mô tả AI đã hỗ trợ những phần nào, không có nghĩa là toàn bộ sản phẩm do tôi tự viết từ đầu. Khi nộp, tôi sẽ kiểm tra lại tính chính xác của từng dòng và bổ sung cụ thể phần mình đã chỉnh sửa, tích hợp hoặc tự thực hiện nếu lịch sử hiện tại chưa thể hiện đầy đủ.
