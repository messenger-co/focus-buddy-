# Focus Buddy 3.0

Học cùng một bạn nhỏ biết đọc sách, nhảy và ăn mừng khi bạn hoàn thành phiên tập trung. Mở [ứng dụng tiếng Việt](https://messenger-co.github.io/focus-buddy-/) trên máy tính hoặc điện thoại. Trang mở ra ở màn đăng nhập: học sinh tạo tài khoản bằng tên đăng nhập, tên gọi và mật khẩu, thầy cô bằng email và mật khẩu ([xem Tài khoản](#tài-khoản)). Học sinh cũng vào được với tư cách khách. Tiến trình, trang phục và kỷ lục trò chơi được lưu trong trình duyệt đang dùng, riêng cho từng tài khoản.

- **Đồng hồ** có phiên mặc định 20 phút và chín chế độ khác, gồm bấm giờ và hẹn giờ tự chọn. Trang Tổng quan dùng đúng chế độ và mục tiêu của bạn. Biểu đồ tuần cộng số phút đã học. Khi tải lại trang, đồng hồ tính tiếp theo mốc thời gian đã lưu. Bạn có thể chọn âm nền và chỉnh âm lượng ngay trong phiên. Trong giờ nghỉ, mở mục **Trò chơi đã ghim** để tìm lại trò của mình.
- **Bạn đồng hành** có phòng thử đồ, các lớp phụ kiện, vị trí tùy chỉnh, bộ đồ lưu sẵn và phản ứng cục bộ. Ba bộ Nhà thực vật, Họa sĩ màu nước và Hoa tiêu nhí có dụng cụ riêng. Trong **Tủ đồ**, bật **Xem tư thế học** để thử. Bạn cũng có thể đổi dụng cụ ngay bên đồng hồ. Trang **Giao diện** cho đổi chủ đề, màu nhấn, nền và mức chuyển động.
- **Trò chơi** có thử thách nhảy đảo, lượn qua vòng, vượt suối, giải đố hang băng, nhảy theo nhạc, luyện gõ, săn kho báu và nhiều hoạt động khác. Trong **[Đường ray đom đóm](https://messenger-co.github.io/focus-buddy-/#/tro-choi/duong-ray)**, xoay các mảnh ray để đưa tàu Buddy qua đủ đèn rồi về ga qua sáu chặng. Kệ trò chơi hỗ trợ tìm không dấu và lọc theo nhóm. Mở một trò và chọn **Ghim trò này** để lưu vào danh sách riêng trên thiết bị. Các trò theo chặng lưu kỷ lục riêng. Phòng 3D có năm trò, camera xoay và chế độ bản đồ 2D.
- **Bảo vệ dữ liệu**: Trong **Cài đặt → Sao lưu và chuyển máy**, bạn có thể xuất JSON chứa tiến trình Buddy, cài đặt tập trung, điểm các màn chơi (kể cả mã có dấu `/`), tranh/khu vườn/phòng nhỏ tự tạo, **phòng học 3D** (`fb3-study-room`), nhật ký và YouTube Music. Trước khi nhập, trang hiển thị số mục theo danh mục, số mục sẽ bị ghi đè và xác nhận riêng. Tệp định dạng phiên bản 1 vẫn được hỗ trợ; chỉ các khóa dữ liệu cục bộ đã được kiểm tra mới được nhập. Không xuất mã đăng nhập/phiên xác thực và không xuất dữ liệu của tài khoản khác trên cùng máy; lịch sử AI chỉ xuất/nhập nếu bạn chọn. Tệp có thể chứa ghi chú cá nhân nên **không đăng công khai**. Tính năng này chỉ phục hồi dữ liệu `localStorage`, không sao chép tài khoản Supabase và không thay thế dữ liệu lưu trên máy chủ.
- **Cập nhật và ngoại tuyến**: Service worker trên GitHub Pages định danh phiên bản bằng **nội dung thực tế của các tài nguyên bản dựng**, không chỉ tên tệp. Nếu phát hiện bộ nhớ đệm được cập nhật, trang thông báo để người dùng **chủ động** tải lại sau khi lưu công việc, không tự ngắt phiên tập trung. Mất mạng hoặc không kiểm tra được cập nhật đều có trạng thái riêng. Trong Cài đặt vẫn có nút **Kiểm tra cập nhật**.
- **Trợ lý** có 11 chế độ học, trả lời bằng tiếng Việt, dừng tạo câu trả lời và tùy chọn lưu lịch sử trên thiết bị. Supabase Edge Function `chat` hỏi `gemini-3.5-flash-lite` trước; khi Gemini hết lượt hoặc lỗi thì chuyển nguyên hội thoại sang `openai/gpt-oss-120b` trên Groq. Gemini chỉ bật khi có secret `GEMINI_API_KEY`; xóa secret đó là quay về Groq. Lưu ý: điều khoản Gemini API yêu cầu người dùng từ 18 tuổi, và gói miễn phí cho phép Google dùng nội dung gửi lên. Câu trả lời hiển thị bảng, trích dẫn và khối mã. Trước khi gửi, ứng dụng nhắc học sinh xóa số điện thoại hoặc email. Nếu phiên khách hết hạn, trợ lý tự tạo phiên mới và gửi lại một lần.
- **Thông báo hết giờ** (tùy chọn) trong trang Giờ tập trung: chuông và thông báo hệ thống khi hết phiên học hoặc giờ nghỉ, kể cả khi bạn đang ở trang khác hoặc thẻ khác.
- **Phòng thảo luận** chỉ đọc tin từ máy chủ, nên không ai nói thay người khác được; lời nhắn, cảm ơn và ghim đều được giữ lại. Nút báo cáo ẩn tin và các tin khác của người đó trên thiết bị của bạn, có nút hoàn tác.
- **Phòng học sinh** mở sẵn các đề tự học. Khi phòng mở, học sinh vào thảo luận bằng tài khoản của mình. Bạn học chỉ thấy biệt danh do trang đặt sẵn, không thấy tên. Để tổ chức thảo luận trực tuyến, quản trị viên triển khai migration, phân công kiểm duyệt và mở dịch vụ theo hướng dẫn Supabase.

### Dự án nghiên cứu Popcorn Brain

Ứng dụng là công cụ can thiệp số của đề tài nghiên cứu Popcorn Brain ở học sinh THCS. **20 phút tập trung vàng** (`/#/tap-trung-vang`) gợi ý một nhiệm vụ trong ngân hàng 100 nhiệm vụ làm trên giấy bằng quy tắc giải thích được, có thể cá nhân hóa bằng AI, rồi hướng dẫn 20 phút làm việc không dùng thiết bị, tự đánh giá và nhận phản hồi. **Hồ sơ nghiên cứu** (`/#/nghien-cuu`) chỉ ghi khi học sinh đồng ý, lưu trên thiết bị và xuất CSV/JSON ẩn danh. **Giới thiệu dự án** (`/#/gioi-thieu-du-an`) trình bày đề tài, kết quả đã báo cáo của nhóm (tách riêng khỏi dữ liệu website) và một bản trải nghiệm dùng dữ liệu mô phỏng. Xem [giải thích cho nhóm nghiên cứu](docs/NGHIEN-CUU.md) và [ghi nhận phần việc có hỗ trợ của AI](docs/DONG-GOP-AI.md).

### Đồ họa Winter Front

Chế độ 3D dùng Three.js đã có sẵn trong dự án, giới hạn độ phân giải render để giảm tải thiết bị. Mô hình xe tăng địch được tái sử dụng khi các lượt xuất hiện thay đổi; các đối tượng đồ họa thuộc về một phiên được thu hồi khi thoát. Nếu WebGL không thể khởi tạo, bị mất ngữ cảnh hoặc phát sinh lỗi render, trò chơi chuyển sang Canvas 2D và hiển thị thông báo để thử lại. Việc đổi 3D/2D **không đặt lại trạng thái ván đang chơi**.

### Star collection and easier arcade levels

The **Star Basket** now collects falling stars and moons as soon as they reach Buddy's basket, supports dragging between lanes, and allows more time on advanced levels. Rhythm, runner and snake levels have more forgiving pacing. The island platformer and glider use swept collision with a larger visual pickup area so overlapping stars don't get skipped between frames. Existing game records remain stored on the device.

### Reconnecting to Supabase from Settings

Open **Cài đặt → Trợ lý và kết nối mạng → Kiểm tra kết nối**. The app checks the real Supabase Auth health endpoint using the **public publishable key**, distinguishes an offline/unreachable server from a missing or expired user session, and refreshes an existing authenticated session once when appropriate. It never sends the service-role key or removes local game progress.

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

Sau đó vào **Cài đặt → Trợ lý và kết nối mạng → Kiểm tra kết nối**: trang báo cả trạng thái máy chủ lẫn trạng thái trợ lý AI.

### Tài khoản

Trang mở ra ở màn đăng nhập, ở bất kỳ địa chỉ nào.

- **Học sinh** chọn tên đăng nhập, ghi tên gọi và mật khẩu rồi vào luôn. Không cần email.
- **Thầy cô** chỉ cần email và mật khẩu. Tên và trường điền sau ở trang **Góc thầy cô** (`/#/thay-co`), nơi mỗi lớp có một quyển sổ riêng để nhận mã QR của các em.
- **Khách** (chỉ dành cho học sinh): bấm **Vào với tư cách khách** ở mục Học sinh. Khách dùng được các trang của học sinh. Vào lớp, nhận thư, gửi ảnh bài làm cho thầy cô và xem bảng xếp hạng thì phải đăng nhập. Mỗi lần mở tab mới, trang hỏi lại.
- **Bố mẹ** có mã 4 số của con thì bấm “Bố mẹ có mã 4 số?” ở màn đăng nhập. Trang **Giờ vàng cùng con** (`/#/ba-nha-dong-hanh/gio-vang-cung-con`) không cần tài khoản.

**Mở một lần trên máy chủ.** Trong Supabase: **Authentication → Sign In / Providers → Email**. Bật **Enable Email provider**, để **Confirm email** tắt, rồi **Save**. Khi mục này chưa bật, trang báo “Trang chưa mở tài khoản”. Khi máy chủ không trả lời, trang báo chưa kết nối được. Trong cả hai trường hợp, học sinh vẫn vào được với tư cách khách để buổi học không bị dừng. Bản dựng không có địa chỉ máy chủ thì không có màn đăng nhập.

**Vì sao Confirm email phải tắt.** Supabase Auth không có tên đăng nhập, nên trang đổi tên của học sinh thành một địa chỉ không có thật, ví dụ `minhanh8a@hocsinh.focus-buddy.invalid`. Không hộp thư nào nhận được thư ở đó, nên bật **Confirm email** là học sinh không tạo được tài khoản. Phần sau dấu `@` nằm trong `src/account/student.ts` và không được đổi, vì mọi tài khoản học sinh đã tạo đều gắn với nó. Cái giá của việc tắt: ai cũng đăng ký được bằng một email thầy cô không phải của mình. Vì vậy, trước khi cấp quyền kiểm duyệt cho một tài khoản, hãy gặp trực tiếp chủ tài khoản và lấy đúng UUID của tài khoản đó.

**Trước khi cả lớp cùng tạo tài khoản.** Supabase giới hạn số lượt đăng ký từ một địa chỉ mạng, tối đa 30 lượt dồn lại trong một lúc ([tài liệu](https://supabase.com/docs/guides/auth/rate-limits)), mà cả phòng máy thường dùng chung một địa chỉ. Hãy nâng mức này trước buổi học trong **Authentication → Rate Limits**, hoặc để các em tạo ở nhà. Em nào chưa tạo được thì vào với tư cách khách trước. Dự án gói miễn phí có thể bị tạm dừng sau 7 ngày ít hoạt động ([tài liệu](https://supabase.com/docs/guides/deployment/going-into-prod)), nên hãy mở thử trang trước ngày dùng.

**Lưu ở đâu.** Máy chủ giữ tên đăng nhập và tên gọi của học sinh (`user_metadata.student`), email, tên, trường và tên các lớp của thầy cô (`user_metadata.teacher`), cùng mật khẩu đã băm. Máy chủ cũng giữ số ngày vào trang liền nhau của mỗi học sinh, họ tên và lớp của em nào tự lên bảng, danh sách em đã nhập mã lớp, thư thầy cô gửi, và ảnh bài làm mà học sinh tự bấm gửi cho thầy cô. Kết quả luyện tập, nhật ký, hồ sơ nghiên cứu và ảnh chưa gửi không lên máy chủ: chúng nằm trong trình duyệt đang dùng. Tin trong phòng thảo luận vẫn lưu trên máy chủ như trước. Trên máy dùng chung, trang cất riêng phần của từng tài khoản (`src/account/shelf.ts`): người đăng nhập sau thấy trang của mình, còn phần của người trước hiện lại khi người đó quay lại. Mọi khách trên một trình duyệt dùng chung một phần, nên khách sau thấy kết quả của khách trước, nhưng không thấy gì của học sinh đã đăng xuất. Khi tạo tài khoản, em chọn được **Mang theo kết quả lúc em là khách**. Phần được cất không mã hóa, nên người biết dùng công cụ của trình duyệt trên máy đó vẫn đọc được. Đăng nhập ở máy khác là một trang mới; muốn mang kết quả theo thì dùng **Cài đặt → Sao lưu và chuyển máy**.

Tên gọi của học sinh và ảnh bài làm em gửi thầy cô nằm trên máy chủ. Hãy ghi điều này vào Phiếu đồng ý (Phiếu IVd) trước khi cho lớp dùng; học sinh có thể dùng tên gọi ngắn thay cho họ tên.

Tài khoản thầy cô chỉ gửi được thư cho em đã nhập mã lớp của mình; quyền kiểm duyệt phòng thảo luận vẫn do quản trị viên cấp riêng. Kết quả thầy cô nhận bằng mã QR nằm trong trình duyệt đã quét, mỗi lớp một mục. Bỏ một lớp không xóa kết quả: các em chuyển sang “chưa xếp lớp” trên máy đó.

**Quên mật khẩu.** Trang không gửi lại được mật khẩu. Người phụ trách đặt một mật khẩu tạm trong **SQL Editor**, chủ tài khoản đăng nhập bằng mật khẩu đó rồi đổi ngay ở mục **Đổi mật khẩu** (học sinh: trong **Cài đặt**; thầy cô: trong **Góc thầy cô**). Tài khoản giữ nguyên, nên kết quả trên máy vẫn còn. Supabase Auth lưu mật khẩu đã băm bằng bcrypt trong cột này ([tài liệu](https://supabase.com/docs/guides/auth/password-security)); hãy thử với một tài khoản thử trước.

```sql
-- Học sinh: tên đăng nhập viết thường, ghép với phần sau dấu @.
update auth.users
set encrypted_password = extensions.crypt('mat-khau-tam-du-dai', extensions.gen_salt('bf', 10))
where email = 'minhanh8a@hocsinh.focus-buddy.invalid';

-- Thầy cô: email đã đăng ký, viết thường.
update auth.users
set encrypted_password = extensions.crypt('mat-khau-tam-du-dai', extensions.gen_salt('bf', 10))
where email = 'ten@truong.edu.vn';
```

**Xóa tài khoản.** Người phụ trách tìm địa chỉ ở trên trong **Authentication → Users** rồi xóa. Kết quả vẫn nằm trên máy nhưng không còn tài khoản để mở, nên hãy xuất tệp sao lưu trước nếu còn cần. Với thầy cô, trên từng máy đã quét, hãy bỏ từng lớp (**Sửa lớp → Bỏ lớp**) trước để kết quả chuyển sang “chưa xếp lớp”.

### Thời gian dùng máy

Trang web không kết nối được với Thời gian sử dụng của iPhone, Digital Wellbeing của Android hay trang thống kê của Windows: các hệ điều hành này không mở số liệu cho trang web. Vì vậy **Nhật ký 7 ngày** lấy số giờ theo ba cách, và học sinh luôn xem lại trước khi lưu.

- **Máy tính.** Trên Chrome và Edge, trang xin quyền bằng hộp hỏi của chính trình duyệt ([Idle Detection](https://developer.mozilla.org/docs/Web/API/Idle_Detection_API)). Khi được phép, trang cộng số phút máy đang được dùng: có người chạm chuột hoặc bàn phím trong 5 phút gần nhất và màn hình không khóa. Trang không biết em mở ứng dụng nào, và chỉ đếm khi trang còn mở, nên số này thường thấp hơn thực tế. Safari và Firefox không có quyền này.
- **Điện thoại.** Học sinh chọn ảnh chụp trang Thời gian sử dụng. Máy đang dùng tự đọc số giờ bằng Tesseract (`src/screentime/readShot.ts`, giấy phép Apache-2.0); phần đọc nặng khoảng 3 MB, tải một lần từ chính trang này. Ảnh không gửi đi đâu và không được lưu. Ảnh trang “Tuần” bị từ chối vì đó là số trung bình.
- **Tự gõ** số phút, như trước.

Bộ đọc ảnh đã thử với 30 ảnh dựng lại theo giao diện iPhone và Android, chưa thử trên ảnh chụp thật của từng hãng máy. Vì vậy trang luôn hỏi lại và đưa cả các số khác thấy trong ảnh.

### Bảng xếp hạng và thư của thầy cô

**Bảng xếp hạng** (`/#/bang-xep-hang`) xếp theo số ngày liền học sinh có vào trang. Máy chủ tự đếm theo ngày Việt Nam: mỗi ngày mở trang một lần là đủ, bỏ một ngày thì đếm lại từ 1. Học sinh chỉ lên bảng khi tự ghi **họ và tên thật** cùng **lớp**, và rời bảng lúc nào cũng được. Ai có tài khoản trên trang cũng đọc được họ tên, lớp và số ngày trên bảng. Vì ai cũng tạo được tài khoản, hãy coi bảng như công khai và ghi rõ việc này trong Phiếu IVd trước khi cho lớp dùng. Thầy cô chỉ xem, không có tên trên bảng.

**Thư của thầy cô.** Trong **Góc thầy cô**, mỗi lớp có một mã 6 ký tự trên bìa sổ. Học sinh chưa có lớp thấy ô **Nhập mã lớp** ở **Trang chủ**, đầu trang **Bảng xếp hạng** và trong **Cài đặt**, và nhập mã một lần. Vào thêm lớp khác ở **Bảng xếp hạng → Lớp của em**. Từ đó thầy cô gửi thư cho cả lớp hoặc riêng một em; thư tự mở trên màn hình học sinh, có tên thầy cô ở cuối, và chờ tới khi phiên 20 phút xong mới hiện. Trang hỏi thư mới mỗi phút khi đang mở. Mã lớp là lớp bảo vệ duy nhất ở đây: ai cũng tạo được tài khoản thầy cô, nên người lạ chỉ nhắn được cho học sinh đã nhập mã của họ. Dặn các em chỉ nhập mã do thầy cô của mình đưa.

**Bật trên máy chủ.** Chạy một lần tệp [`supabase/migrations/202612240001_streaks_and_letters.sql`](supabase/migrations/202612240001_streaks_and_letters.sql). Khi chưa chạy, trang vẫn dùng được và hai phần này báo chưa mở. Dữ liệu nằm trong schema `buddy_class`, chỉ đi qua các hàm `fb_*` tự kiểm tra người gọi. Thư hết hạn sau 90 ngày.

**Gỡ một tên khỏi bảng** (tên đùa, tên người khác) trong **SQL Editor**:

```sql
delete from buddy_class.board where full_name = 'Tên cần gỡ' and class = '8A';
```

Thầy cô không mở được **Hồ sơ nghiên cứu**, **Tiến trình** và mã QR của học sinh: mỗi em tự tạo mã trên máy của mình, thầy cô chỉ quét ở **Nhận kết quả của lớp**.

### Sổ lớp và ảnh bài làm

Trong **Góc thầy cô** (`/#/thay-co`), mỗi lớp là một quyển sổ trên bàn. Bấm vào sổ thì sổ mở ra ngay bên dưới, có bốn trang:

- **Học sinh**: danh sách xếp theo tên, số bài mỗi em đã gửi, nút viết thư, nút đưa một em ra khỏi lớp (trang hỏi lại trước khi làm).
- **Bài làm**: ảnh các em gửi, mới nhất trước, xem được riêng từng em. Mở một ảnh thì em thấy “Thầy cô đã xem”. Từ ảnh, thầy cô viết thư cho em hoặc gỡ ảnh.
- **Thư**: viết cho cả lớp hoặc một em, xem ai đã mở, thu hồi.
- **Kết quả**: số em đã quét mã trên máy này, và đường sang **Nhận kết quả của lớp**.

Bìa sổ có mã lớp. **Chiếu lên bảng** hiện mã thật to cùng tên các em vừa vào. Lớp chưa có em nào thì có thêm nút **Chép lời mời gửi nhóm lớp**, chép sẵn lời nhắn có đường dẫn và mã.

**Đáp án và bộ sưu tập.** Hết 20 phút, đáp án tự mở ra để học sinh so với trang giấy (ở **App dẫn 5 bước** thì hiện ở bước 5, sau khi em tự chấm). 11 thử thách của nhóm nghiên cứu có đáp án của nhóm; 89 nhiệm vụ còn lại có đáp án tham khảo do AI soạn, chờ nhóm duyệt (`src/golden/answers.ts`). Bấm **Thêm vào bộ sưu tập** để đưa ảnh trang giấy vào mục **Bộ sưu tập bài làm** ở trang 20 phút, trên máy của em: điện thoại mở camera của máy, máy tính có webcam thì đếm 3 giây rồi chụp, máy khác thì chọn ảnh có sẵn.

**Ảnh bài làm.** Ảnh chỉ lên máy chủ khi em bấm **Gửi cho …** dưới từng ảnh. Chỉ thầy cô của lớp đó mở được. Em bấm **Thu hồi**, xóa ảnh, rời lớp hoặc bị xóa tài khoản thì bản trên máy chủ mất theo. Ảnh hết hạn sau 60 ngày. Mỗi em gửi tối đa 12 ảnh một ngày và để thầy cô giữ tối đa 40 ảnh; trang thu nhỏ ảnh xuống dưới 420 kB trước khi gửi, và ngừng nhận khi tổng số ảnh chạm 200 MB, vì gói miễn phí của Supabase chỉ có 500 MB. Dặn các em chụp trang giấy, đừng chụp mặt người, và ghi việc này vào Phiếu IVd trước khi dùng.

**Bật trên máy chủ.** Chạy một lần tệp [`supabase/migrations/202612240002_class_works.sql`](supabase/migrations/202612240002_class_works.sql), sau tệp của bảng xếp hạng. Khi chưa chạy, sổ lớp vẫn dùng được, chỉ chưa có trang **Bài làm** và nút **Gửi cho …**; hai phần này tự hiện ra sau khi chạy.

**Kết thúc sớm để thử trang.** Bấm nhanh 7 lần vào đồng hồ khi phiên đang chạy (cả ở **App dẫn 5 bước**) thì phiên dừng ngay và đáp án mở ra. Phiên đó được ghi là dừng sớm và không được tính.

### Bức tranh của lớp

Mỗi lớp có một bức tranh phố bên sông ban đêm. Một phiên 20 phút trọn vẹn của một em thắp thêm đèn cho tranh. Học sinh thấy tranh ở **Trang chủ**; thầy cô thấy ở sổ lớp, trang **Cùng ngồi**, có danh sách em đang ngồi lúc này, nút **Chiếu lên bảng**, và ô đổi số phiên cần có (10 đến 500). Trên bảng có đồng hồ **Bắt đầu 20 phút** cho cả lớp, hết giờ thì kêu chuông; đồng hồ trên máy từng em vẫn là đồng hồ quyết định phiên có được tính hay không.

Máy chủ tự tính giờ bắt đầu và kết thúc, nên phiên ngắn hơn 19 phút 30 giây không thắp đèn, và phiên bắt đầu lúc mất mạng cũng không được tính vào tranh. Học sinh chỉ thấy con số của cả lớp và số phiên của chính mình.

**Bật trên máy chủ.** Chạy một lần tệp [`supabase/migrations/202612280001_class_lights.sql`](supabase/migrations/202612280001_class_lights.sql), sau hai tệp trước. Khi chưa chạy, trang vẫn dùng bình thường và không hiện phần này.

### Câu chuyện bảy tập

**Quả chuông không người kéo** (`/#/vu-an`, có thẻ dẫn vào ở **Trang chủ** và **20 phút vàng**) là một câu chuyện bảy tập. Mỗi tập là một câu đố giải trên giấy trong một phiên 20 phút. Đủ 20 phút thì học sinh so kết quả, đọc lời giải, và tập sau mở. **In phiếu** in một tập ra một trang A4 có chỗ ghi tên và ô li để làm bài, không có đáp án, cho lớp không dùng màn hình. Lời dẫn, câu đố và đáp án nằm trong `src/case/episodes.ts`; sửa câu đố thì chạy `npx vitest run src/case` để chắc vẫn có đúng một đáp án.

### Chăm Buddy

Buddy có ba thanh trạng thái: **No bụng**, **Tò mò**, **Thư thái**. Mỗi phiên 20 phút trọn vẹn làm cả ba thanh đầy lên một chút và cho học sinh một lượt chăm: cho ăn, đọc sách hoặc đi dạo (`/#/cham-buddy`, có thẻ dẫn vào ở **Trang chủ** và trong khung trò chuyện của Buddy). Các thanh hạ dần theo ngày nhưng không xuống dưới một phần tư, và trang không trách học sinh nghỉ. Càng nhiều phiên trọn vẹn, Buddy càng lên cấp: phòng có thêm đồ, Buddy có thêm thứ để mặc. Luật nằm trong `src/care/care.ts`. Tài khoản thầy cô không có phần này.

### Người quản lý trang

Người quản lý có thêm trang **Quản lý trang** (`/#/quan-ly`, có thẻ dẫn vào ở **Trang chủ** và trong menu):

- **Ai đang ở đây**: số người đang mở trang, kể cả khách, và mỗi người đang xem trang nào.
- **Mời**: chọn người rồi mời vào một phiên 20 phút, câu chuyện, một phòng thảo luận… Lời mời hiện ngay trên màn hình của họ.
- **Nhắn cho cả trang**: lời nhắn hiện trên mọi trang, trong 24 giờ, và gỡ được.
- **Xếp lớp**: thêm học sinh có tài khoản vào lớp của một thầy cô, hoặc đưa ra. Em được thêm nhận thông báo và tự rời lớp được.
- **Khởi động lại trang**: mọi trang đang mở tải lại. Ai đang trong phiên 20 phút thì tải lại khi xong phiên.

Ở **Phòng thảo luận**, người quản lý xóa được mọi tin và mời ai đó ra khỏi phòng (1 giờ, 1 ngày, 1 tuần, hoặc tới khi cho vào lại). Người bị mời ra được nhận ra theo tài khoản; khách xóa dữ liệu trình duyệt thì có thể vào lại như người mới.

Chạy lần lượt [`202701010001_discussion_manager.sql`](supabase/migrations/202701010001_discussion_manager.sql) và [`202701020001_site_and_talk.sql`](supabase/migrations/202701020001_site_and_talk.sql), rồi chủ cơ sở dữ liệu thêm người quản lý bằng SQL (câu lệnh nằm ở đầu tệp thứ nhất). Quyền do máy chủ kiểm tra ở từng lệnh. Máy chủ giữ trang đang mở của mỗi người tới 10 phút sau khi họ rời đi; chân mọi trang có ghi điều này.

### Bản xem thử cho ban giám khảo và khách

Đường dẫn `/#/xem-thu`, hoặc nút **Xem thử** ở màn hình đăng nhập, mở cả trang web với dữ liệu mẫu, không cần tài khoản: máy của một học sinh sau bảy tuần, và máy của cô giáo dạy lớp ấy.

- Thanh trên cùng luôn ghi **Dữ liệu mẫu**, có nút đổi **Học sinh | Thầy cô** và **Thoát**.
- Thanh hướng dẫn dẫn qua mười trang trong khoảng ba phút, kèm lời giới thiệu cho từng trang. Bước cuối là số liệu thật trong báo cáo.
- Khi đồng hồ 20 phút chạy, bấm **Tua tới 10 giây cuối** để xem lúc hết giờ. Nút này chỉ có trong bản xem thử.
- Ở bước 1, bấm **Tải sẵn để trình bày khi không có mạng** một lần khi còn mạng. Sau đó ngắt mạng vẫn trình bày được.
- Dữ liệu mẫu nằm riêng trong thẻ trình duyệt đang mở. Dữ liệu của người dùng thật trên máy đó không bị đọc hay sửa. Đóng thẻ hoặc bấm **Thoát** là xóa hết. Mã QR trong bản xem thử không quét được vào lớp thật.

### Tờ giới thiệu, ảnh khi gửi đường dẫn, và cài lên máy

- **Tờ giới thiệu A4** có mã QR mở bản xem thử: `public/assets/to-gioi-thieu.pdf`, có đường dẫn ở trang giới thiệu dự án. Sửa chữ trong `docs/to-gioi-thieu/to-gioi-thieu.html` rồi chạy `node docs/to-gioi-thieu/in.mjs`. Lệnh ấy cũng làm lại ảnh hiện ra khi gửi đường dẫn qua Zalo, Messenger và các biểu tượng của ứng dụng.
- **Cài lên máy**: trong **Cài đặt**, mục **Cài lên máy và cập nhật**. Trên iPhone thì dùng nút Chia sẻ của Safari.
- Gõ thiếu dấu `#` (ví dụ `/focus-buddy-/xem-thu`) thì trang tự chuyển tới đúng chỗ (`public/404.html`).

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
