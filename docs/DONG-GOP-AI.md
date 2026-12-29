# Ghi nhận phần việc có hỗ trợ của AI

Tài liệu này ghi rõ phần nào của Focus Buddy do nhóm nghiên cứu cung cấp và phần nào được làm với sự hỗ trợ của trợ lý lập trình AI (Claude Code). Mục đích là minh bạch với ban giám khảo và giúp nhóm biết phần nào cần tự kiểm tra lại.

## Nhóm nghiên cứu cung cấp

- Tên đề tài, lĩnh vực dự thi và mục tiêu nghiên cứu.
- Năm tiêu chí của Bộ chỉ số Popcorn Brain và thang điểm 1–5.
- Các trường của Nhật ký Dấu chân số 7 ngày.
- Quy trình 5 giai đoạn của “20 phút tập trung vàng” và tên trợ lý “Cứu trợ tập trung”.
- Các số liệu đã báo cáo: 7 tuần can thiệp kết hợp, 360 học sinh được theo dõi, chỉ số trung bình 2,63 → 3,86.
- Bộ thử thách tình huống “20 phút thử thách”, ảnh và áp phích của chiến dịch.

## Trợ lý AI hỗ trợ

Mỗi mục dưới đây là một commit trên nhánh `claude/confident-mccarthy-ua69f4`. Mã nguồn, kiểm thử và chữ hiển thị trong các commit này do trợ lý AI viết theo yêu cầu của nhóm.

| Commit | Nội dung |
| --- | --- |
| `b3ea623` | Hồ sơ nghiên cứu cục bộ: đồng ý tham gia, mã tham gia, lịch sử bộ chỉ số, nhật ký 7 ngày, xuất CSV/JSON |
| `56ba378` | Sửa lỗi hiệu ứng chuyển trang làm lệch các lớp phủ toàn màn hình |
| `396bc97` | Luồng 20 phút tập trung vàng, bộ quy tắc chọn nhiệm vụ, phần cá nhân hóa bằng AI có phương án dự phòng |
| `c48bf35` | Biểu đồ tiến bộ kèm công thức |
| `cbf50bf` | Trang “Giới thiệu dự án” và bản trải nghiệm mô phỏng |
| `678bc92` | Thanh điều hướng ngang chia nhóm |
| `d312618` | Mục “20 PHÚT TẬP TRUNG VÀNG” trên trang chủ |

Các bản cập nhật trước đó (giao diện, trò chơi, trợ lý học tập, kết nối Supabase) đã được hợp nhất vào `main` từ cùng nhánh này và cũng được làm với trợ lý AI.

## Nội dung do AI soạn cần nhóm duyệt

- 89 nhiệm vụ đọc hiểu, quan sát, ghi nhớ, tư duy và học tập theo môn trong `src/golden/taskBank.ts` (15) và `src/golden/missions.ts` (74), kèm độ khó, tiêu chí rèn luyện và hình minh họa vẽ bằng mã. Ứng dụng ghi “chờ nhóm nghiên cứu duyệt” cho các nhiệm vụ này.
- Trọng số của bộ quy tắc chọn nhiệm vụ trong `src/golden/select.ts` (+3, +2, +2, −2, −3, −1, +0,5) và quy tắc tăng, giảm độ khó. Đây là đề xuất ban đầu, chưa được kiểm định.
- Các câu phản hồi theo quy tắc trong `src/golden/feedback.ts`.
- Lời văn trên trang “Giới thiệu dự án”, gồm mô tả Popcorn Brain, các hạn chế và kiến trúc kỹ thuật.
- Ba hồ sơ mô phỏng A, B, C trong bản trải nghiệm. Đây là dữ liệu bịa ra để minh họa, có nhãn “DỮ LIỆU MÔ PHỎNG”, không phải học sinh thật.

- Ba ảnh nền chỉ có đồ vật (bàn học ban đêm, `public/assets/campaign/desk-*.webp`) do nhóm tạo bằng công cụ tạo ảnh AI và giữ nguyên dấu của công cụ ở góc ảnh. Các ảnh nền có học sinh do AI tạo đã được gỡ; áp phích của chiến dịch vẫn có hình vẽ học sinh.

## Trợ lý AI không làm

- Không tạo, ước lượng hay chỉnh sửa số liệu nghiên cứu. Mọi số liệu lịch sử lấy nguyên văn từ nhóm.
- Không viết mô tả mức độ hay ngưỡng phân loại cho bộ chỉ số, vì nhóm chưa cung cấp.
- Không mô tả phương pháp nghiên cứu, cách chọn mẫu hay cách đo của đề tài.
- Không đổi cơ sở dữ liệu Supabase, Edge Function, khóa API hay cấu hình triển khai trong các commit trên.

## Trợ lý AI bên trong ứng dụng

Đây là phần khác với việc dùng AI để viết mã. Khi học sinh bấm “Nhờ AI chọn bài” hoặc xin góp ý, ứng dụng gọi mô hình `gemini-3.5-flash-lite` (Google), hoặc `openai/gpt-oss-120b` (Groq) khi Gemini hết lượt hay gặp lỗi, qua Supabase Edge Function. Nội dung AI viết luôn có nhãn “Do AI tạo”. Khi AI lỗi hoặc không có mạng, ứng dụng dùng bộ quy tắc trên máy.
