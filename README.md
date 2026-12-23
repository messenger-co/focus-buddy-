# Focus Buddy 3.0

Học cùng một bạn nhỏ biết đọc sách, nhảy và ăn mừng khi bạn hoàn thành phiên tập trung. Mở [ứng dụng tiếng Việt](https://messenger-co.github.io/focus-buddy-/) trên máy tính hoặc điện thoại. Tiến trình, trang phục và kỷ lục trò chơi được lưu trong trình duyệt đang dùng.

- **Đồng hồ** có phiên mặc định 20 phút và chín chế độ khác, gồm bấm giờ và hẹn giờ tự chọn. Trang Tổng quan dùng đúng chế độ và mục tiêu của bạn. Biểu đồ tuần cộng số phút đã học. Khi tải lại trang, đồng hồ tính tiếp theo mốc thời gian đã lưu. Bạn có thể chọn âm nền và chỉnh âm lượng ngay trong phiên. Trong giờ nghỉ, mở mục **Trò chơi đã ghim** để tìm lại trò của mình.
- **Bạn đồng hành** có phòng thử đồ, các lớp phụ kiện, vị trí tùy chỉnh, bộ đồ lưu sẵn và phản ứng cục bộ. Ba bộ Nhà thực vật, Họa sĩ màu nước và Hoa tiêu nhí có dụng cụ riêng. Trong **Tủ đồ**, bật **Xem tư thế học** để thử. Bạn cũng có thể đổi dụng cụ ngay bên đồng hồ. Trang **Giao diện** cho đổi chủ đề, màu nhấn, nền và mức chuyển động.
- **Trò chơi** có thử thách nhảy đảo, lượn qua vòng, vượt suối, giải đố hang băng, nhảy theo nhạc, luyện gõ, săn kho báu và nhiều hoạt động khác. Trong **[Đường ray đom đóm](https://messenger-co.github.io/focus-buddy-/#/tro-choi/duong-ray)**, xoay các mảnh ray để đưa tàu Buddy qua đủ đèn rồi về ga qua sáu chặng. Kệ trò chơi hỗ trợ tìm không dấu và lọc theo nhóm. Mở một trò và chọn **Ghim trò này** để lưu vào danh sách riêng trên thiết bị. Các trò theo chặng lưu kỷ lục riêng. Phòng 3D có năm trò, camera xoay và chế độ bản đồ 2D.
- **Bảo vệ dữ liệu**: Trong **Cài đặt & tài khoản → Sao lưu & chuyển thiết bị**, bạn có thể xuất JSON chứa tiến trình Buddy, cài đặt tập trung, điểm các màn chơi (kể cả mã có dấu `/`), tranh/khu vườn/phòng nhỏ tự tạo, **phòng học 3D** (`fb3-study-room`), nhật ký và YouTube Music. Trước khi nhập, trang hiển thị số mục theo danh mục, số mục sẽ bị ghi đè và xác nhận riêng. Tệp định dạng phiên bản 1 vẫn được hỗ trợ; chỉ các khóa dữ liệu cục bộ đã được kiểm tra mới được nhập. Không xuất mã đăng nhập/phiên xác thực; lịch sử AI chỉ xuất/nhập nếu bạn chọn. Tệp có thể chứa ghi chú cá nhân nên **không đăng công khai**. Tính năng này chỉ phục hồi dữ liệu `localStorage`, không sao chép tài khoản Supabase và không thay thế dữ liệu lưu trên máy chủ.
- **Cập nhật và ngoại tuyến**: Service worker trên GitHub Pages định danh phiên bản bằng **nội dung thực tế của các tài nguyên bản dựng**, không chỉ tên tệp. Nếu phát hiện bộ nhớ đệm được cập nhật, trang thông báo để người dùng **chủ động** tải lại sau khi lưu công việc, không tự ngắt phiên tập trung. Mất mạng hoặc không kiểm tra được cập nhật đều có trạng thái riêng. Trong Cài đặt vẫn có nút **Kiểm tra cập nhật**.
- **Trợ lý** có 11 chế độ học, trả lời bằng tiếng Việt, dừng tạo câu trả lời và tùy chọn lưu lịch sử trên thiết bị. Groq chạy mô hình `openai/gpt-oss-120b` sau Supabase Edge Function. Câu trả lời hiển thị bảng, trích dẫn và khối mã. Trước khi gửi, ứng dụng nhắc học sinh xóa số điện thoại hoặc email. Nếu phiên khách hết hạn, trợ lý tự tạo phiên mới và gửi lại một lần.
- **Thông báo hết giờ** (tùy chọn) trong trang Giờ tập trung: chuông và thông báo hệ thống khi hết phiên học hoặc giờ nghỉ, kể cả khi bạn đang ở trang khác hoặc thẻ khác.
- **Phòng thảo luận** kiểm tra lại mọi tin nhận từ thiết bị khác (không giả danh hệ thống, không sửa lời người khác, giới hạn tốc độ gửi). Nút báo cáo ẩn tin và các tin khác của người đó trên thiết bị của bạn, có nút hoàn tác.
- **Phòng học sinh** mở sẵn các đề tự học. Khi phòng mở, vào **Cài đặt & tài khoản** để nhận liên kết đăng nhập qua email. Bạn học chỉ thấy biệt danh. Để tổ chức thảo luận trực tuyến, quản trị viên triển khai migration, phân công kiểm duyệt và mở dịch vụ theo hướng dẫn Supabase.

### Dự án nghiên cứu Popcorn Brain

Ứng dụng là công cụ can thiệp số của đề tài nghiên cứu Popcorn Brain ở học sinh THCS. **20 phút tập trung vàng** (`/#/tap-trung-vang`) gợi ý một nhiệm vụ bằng quy tắc giải thích được, có thể cá nhân hóa bằng AI, rồi hướng dẫn 20 phút làm việc không dùng thiết bị, tự đánh giá và nhận phản hồi. **Hồ sơ nghiên cứu** (`/#/nghien-cuu`) chỉ ghi khi học sinh đồng ý, lưu trên thiết bị và xuất CSV/JSON ẩn danh. **Giới thiệu dự án** (`/#/gioi-thieu-du-an`) trình bày đề tài, kết quả đã báo cáo của nhóm (tách riêng khỏi dữ liệu website) và một bản trải nghiệm dùng dữ liệu mô phỏng. Xem [giải thích cho nhóm nghiên cứu](docs/NGHIEN-CUU.md) và [ghi nhận phần việc có hỗ trợ của AI](docs/DONG-GOP-AI.md).

### Đồ họa Winter Front

Chế độ 3D dùng Three.js đã có sẵn trong dự án, giới hạn độ phân giải render để giảm tải thiết bị. Mô hình xe tăng địch được tái sử dụng khi các lượt xuất hiện thay đổi; các đối tượng đồ họa thuộc về một phiên được thu hồi khi thoát. Nếu WebGL không thể khởi tạo, bị mất ngữ cảnh hoặc phát sinh lỗi render, trò chơi chuyển sang Canvas 2D và hiển thị thông báo để thử lại. Việc đổi 3D/2D **không đặt lại trạng thái ván đang chơi**.

### Star collection and easier arcade levels

The **Star Basket** now collects falling stars and moons as soon as they reach Buddy's basket, supports dragging between lanes, and allows more time on advanced levels. Rhythm, runner and snake levels have more forgiving pacing. The island platformer and glider use swept collision with a larger visual pickup area so overlapping stars don't get skipped between frames. Existing game records remain stored on the device.

### Reconnecting to Supabase from Settings

Open **Cài đặt & tài khoản → Kết nối máy chủ Supabase → Kết nối lại Supabase**. The app checks the real Supabase Auth health endpoint using the **public publishable key**, distinguishes an offline/unreachable server from a missing or expired user session, and refreshes an existing authenticated session once when appropriate. It never sends the service-role key or removes local game progress.

If the page says **Supabase is not configured**, the GitHub Pages build is missing configuration. In the repository go to **Settings → Secrets and variables → Actions → Variables**, then configure:

- `VITE_SUPABASE_URL` — the project's HTTPS endpoint (`https://<project-ref>.supabase.co`)
- `VITE_SUPABASE_PUBLISHABLE_KEY` — the project's **publishable** public key only

The workflow `.github/workflows/deploy.yml` reads these repository variables during `npm run build`. Trigger a fresh GitHub Pages deployment after saving them. **Never put a `service_role`, secret API key, password, access token or Groq key in a `VITE_` variable or commit it to the repository.** The online discussion feature separately requires the Supabase room migrations, a verified email account, moderator setup, and the administrator-controlled `enabled` setting described in `supabase/README.md`.

### Cập nhật Edge Function (cần quản trị viên)

Bản này sửa cách gọi Groq cho `openai/gpt-oss-120b`: mô hình GPT-OSS không nhận tham số `reasoning_format`, nên hàm `chat` nay dùng `include_reasoning: false` và `max_completion_tokens`. `ALLOWED_ORIGIN` có thể ghi nhiều nguồn, cách nhau bằng dấu phẩy (ví dụ `https://messenger-co.github.io,http://localhost:5173`). Thay đổi chỉ có hiệu lực sau khi quản trị viên triển khai lại hai hàm:

```sh
supabase functions deploy chat --project-ref lrihuhrfsnmkwcvouudd
supabase functions deploy moderate --project-ref lrihuhrfsnmkwcvouudd
```

Sau đó vào **Cài đặt & tài khoản → Kết nối lại Supabase**: trang báo cả trạng thái máy chủ lẫn trạng thái trợ lý AI.

### Tài khoản thầy cô

Thầy cô tạo tài khoản ở trang **Góc thầy cô** (`/#/thay-co`): họ tên, trường (không bắt buộc), email và mật khẩu. Mỗi lớp có một quyển sổ riêng để nhận mã QR của các em. Trang nhận kết quả vẫn dùng được khi không có tài khoản, như trước.

**Mở một lần trên máy chủ.** Trong Supabase: **Authentication → Sign In / Providers → Email → Enable Email provider → Save**. Khi mục này còn tắt, trang hỏi máy chủ, báo “Tài khoản thầy cô chưa mở” và chỉ cách nhận kết quả không cần tài khoản.

**Lưu ở đâu.** Máy chủ chỉ giữ tên, trường, email và tên các lớp (`user_metadata.teacher` của tài khoản). Kết quả của học sinh nằm trong trình duyệt đã quét, mỗi lớp một mục, và không bao giờ được gửi lên. Bỏ một lớp không xóa kết quả: các em chuyển sang “chưa xếp lớp” trên máy đó. Tài khoản thầy cô không có quyền gì hơn phiên khách; quyền kiểm duyệt phòng thảo luận vẫn do quản trị viên cấp riêng.

**Xác nhận email.** Để **Confirm email** tắt cho tới khi dự án có máy chủ gửi thư (SMTP) riêng, vì dịch vụ thư mặc định của Supabase chỉ gửi tới thành viên của tổ chức. Khi mục này tắt, ai cũng đăng ký được bằng một email không phải của mình. Vì vậy, trước khi cấp quyền kiểm duyệt cho một tài khoản, hãy gặp trực tiếp chủ tài khoản và lấy đúng UUID của tài khoản đó.

**Quên mật khẩu.** Người phụ trách đặt một mật khẩu tạm trong **SQL Editor**; thầy cô đăng nhập bằng mật khẩu đó rồi đổi ngay ở mục **Đổi mật khẩu**. Tài khoản giữ nguyên, nên danh sách lớp và kết quả đã quét vẫn còn. Supabase Auth lưu mật khẩu đã băm bằng bcrypt trong cột này ([tài liệu](https://supabase.com/docs/guides/auth/password-security)); hãy thử với một tài khoản thử trước.

```sql
update auth.users
set encrypted_password = extensions.crypt('mat-khau-tam-du-dai', extensions.gen_salt('bf', 10))
where email = 'ten@truong.edu.vn';
```

**Xóa tài khoản.** Trên từng máy đã quét, thầy cô bỏ các lớp trong **Sửa danh sách lớp** để kết quả chuyển sang “chưa xếp lớp”, nơi đọc và xóa được mà không cần đăng nhập. Sau đó người phụ trách xóa tài khoản trong **Authentication → Users**.

## Chạy tại máy

Dùng Node.js 22.12 trở lên (`npm start` chạy `server.ts` bằng `--experimental-strip-types`). Từ thư mục gốc, chạy các lệnh sau.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Điền URL và khóa **publishable** của dự án Supabase trong `.env.local` để thử tính năng trực tuyến. Đồng hồ, nhật ký, Buddy và các trò chơi dùng được ở chế độ cục bộ. Sau lần mở trực tuyến, trình duyệt hỗ trợ service worker có thể tải lại giao diện và hoạt động đã ghé khi mất mạng.

## Xuất bản lên GitHub Pages

1. Chọn **GitHub Actions** ở **Settings → Pages → Build and deployment** của kho `messenger-co/focus-buddy-`.
2. Trong **Settings → Secrets and variables → Actions → Variables**, đặt `VITE_BASE_PATH` thành `/focus-buddy-/`, `VITE_SUPABASE_URL` thành `https://lrihuhrfsnmkwcvouudd.supabase.co` và `VITE_SUPABASE_PUBLISHABLE_KEY` thành khóa công khai của dự án. Mọi biến Vite đã biên dịch đều có thể đọc được trong trình duyệt.
3. Chạy các lệnh kiểm thử bên dưới rồi đẩy mã lên nhánh tính năng. Khi thay đổi vào `main`, workflow **Triển khai GitHub Pages** chạy kiểm thử, tạo bản dựng rồi xuất bản thư mục `dist`.
4. Mở trang, tải lại một đường dẫn như `/#/tro-choi/hang-bang`, rồi mở đồng hồ trên điện thoại. Đường dẫn cũ của trò Đảo Xanh chuyển về kệ trò chơi. Hướng dẫn cấp quyền và triển khai dịch vụ phía máy chủ có trong [tài liệu Supabase](supabase/README.md).

```sh
npm test
npm run test:edge
npm run test:community
VITE_BASE_PATH=/focus-buddy-/ npm run build
npm run preview
```

Xem các tình huống kiểm tra tương tác trong [hướng dẫn kiểm thử](KIEM-THU.md).
