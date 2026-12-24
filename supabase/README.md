# Supabase cho Focus Buddy

GitHub Actions triển khai phần giao diện. Quản trị viên dự án Supabase quản lý Auth, khóa Groq, Edge Function và quyền mở phòng. Đồng hồ, XP, nhật ký học, trang phục và kỷ lục dùng bộ nhớ của trình duyệt.

## Trợ lý Groq

1. Trong **Authentication**, bật **Anonymous Sign-Ins** để trợ lý có thể cấp phiên khách. Trong **Sign In / Providers → Email**, bật **Enable Email provider** và để **Confirm email** tắt: trang cần mục này để học sinh và thầy cô tạo tài khoản, và học sinh không có hộp thư để xác nhận. Xem [Tài khoản](../README.md#tài-khoản). Cấu hình Site URL/redirect của dự án cho `https://messenger-co.github.io/focus-buddy-/`.
2. Kiểm tra các **Edge Function Secrets** hiện có. `GROQ_API_KEY` là khóa riêng, `GROQ_MODEL` có giá trị `openai/gpt-oss-120b` và `ALLOWED_ORIGIN` có giá trị `https://messenger-co.github.io`. Điền khóa riêng trực tiếp trong Supabase. Tệp `.env.edge.example` minh họa định dạng. Khi thay khóa, cập nhật secret ở đây.
3. Dùng Supabase CLI với tài khoản có quyền triển khai. Thử trên dự án thử nghiệm trước. Lệnh dành cho dự án chính như sau.

```sh
supabase login
supabase functions deploy chat --project-ref lrihuhrfsnmkwcvouudd
curl -fsS https://lrihuhrfsnmkwcvouudd.supabase.co/functions/v1/chat/health
```

Bản hàm mới trả `ready: true`, `studyModes: true` và tên mô hình khi cấu hình hợp lệ. Kiểm tra thêm bằng một câu hỏi ngắn trong ứng dụng để xác nhận đường đi qua Auth và nhà cung cấp. Trang mới cũng có thể gửi tùy chọn học cho bản hàm cũ. Xem [chi tiết yêu cầu và hạn mức](functions/README.md).

## Giọng nói của Buddy (ElevenLabs)

Hàm `buddy-voice` đọc câu trả lời của Buddy bằng ElevenLabs (mô hình `eleven_flash_v2_5`, tiếng Việt), nhà cung cấp giọng nói duy nhất của trang. Trình duyệt chỉ phát âm thanh. Giọng nói bật sẵn cho mọi người; học sinh tắt được trong **Cài đặt Buddy → Giọng nói của Buddy**.

Gói Free của ElevenLabs không cần thẻ, có 10.000 credit mỗi tháng. Flash v2.5 tính 0,5 credit mỗi ký tự, tức khoảng 20.000 ký tự mỗi tháng. Mọi nhân vật nói bằng giọng Tom (`Jm5cgWlt6F9yZdt6v8PC`, giọng nam miền Nam) từ Voice Library. Gói Free không dùng được giọng Voice Library qua API: ElevenLabs trả `payment_required`, khi đó hàm đọc bằng giọng dự phòng Will và ghi `voice_refused` vào nhật ký. Hàm thử lại Tom sau mỗi giờ, nên khi tài khoản lên gói trả phí, giọng Tom tự hoạt động mà không cần triển khai lại. Học sinh cũng chọn được bốn giọng premade: Jessica, Alice, Will và Charlie.

1. Tạo khóa API trên ElevenLabs (Developers → API Keys). Bật quyền Text to Speech và Voices (đọc).
2. Trong **Edge Function Secrets**, thêm `ELEVENLABS_API_KEY`. Chỉ điền khóa trong Supabase. Không đặt khóa trong biến `VITE_`, tệp `.env` của giao diện hay kho mã. Hàm dùng lại `ALLOWED_ORIGIN`, `SUPABASE_URL` và `SUPABASE_ANON_KEY` sẵn có.
3. Có thể đặt hạn mức qua các secret `VOICE_MAX_CHARS`, `VOICE_USER_REQUESTS_PER_HOUR`, `VOICE_USER_CHARS_PER_DAY`, `VOICE_GLOBAL_CHARS_PER_DAY` và `VOICE_GLOBAL_REQUESTS_PER_MINUTE`. [Tệp mẫu](.env.edge.example) ghi giá trị mặc định. Mặc định giữ dưới gói Free: 640 ký tự mỗi ngày cho cả trang (tối đa 19.840 mỗi tháng), 400 ký tự mỗi ngày cho một học sinh và 10 yêu cầu mỗi phút.
4. Triển khai lại hàm `buddy-voice`.

```sh
supabase functions deploy buddy-voice --project-ref lrihuhrfsnmkwcvouudd
curl -fsS https://lrihuhrfsnmkwcvouudd.supabase.co/functions/v1/buddy-voice/health
```

Kết quả đúng là `{"ready":true,"engine":"elevenlabs"}`. `config.toml` đặt `verify_jwt = false` cho `buddy-voice`: hàm tự kiểm tra phiên qua Auth (kể cả phiên khách), nguồn gọi, giọng nằm trong danh sách đã duyệt và hạn mức trước khi gọi ElevenLabs. Hàm xin âm thanh `pcm_24000` và chia thành khung `len32-frames` cho trình duyệt. Hàm không nhận giọng tùy ý và không ghi văn bản, mã người dùng hay khóa vào nhật ký. Câu soạn sẵn không chứa thông tin cá nhân được giữ trong bộ nhớ của hàm và trên máy học sinh, nên chỉ tốn credit một lần. Khi ElevenLabs từ chối khóa hoặc hết credit, nhật ký có sự kiện `elevenlabs_account`; Buddy quay lại âm thanh blip và báo nhẹ một lần "Giọng nói AI tạm thời không khả dụng".

## Phòng thảo luận có kiểm duyệt

1. Chạy `npm run test:community` tại thư mục gốc. Workflow **Kiểm tra phòng học trực tuyến** chạy thêm `npm run test:community:network` trên dịch vụ Supabase tạm có Auth và Realtime. Để chạy ở máy riêng, cần Docker, Supabase CLI 3.2.0, psql và các cổng 57620–57622 còn trống. Trên dự án thử nghiệm, duyệt và áp dụng lần lượt [migration tạo phòng](migrations/202611190001_moderated_rooms.sql), [migration kênh riêng](migrations/202611200001_private_room_channels.sql) và [migration thông báo](migrations/202611200002_room_revisions.sql) trong SQL Editor bằng tài khoản quản trị. Migration chạy một giao dịch, tạo schema riêng và đóng phòng mặc định. Kiểm tra danh mục migration nếu dùng CLI để tránh áp dụng trùng.
2. Để **Confirm email** tắt như ở phần trên; phòng thảo luận nhận mọi phiên đã đăng nhập, kể cả tài khoản học sinh. Trong Realtime, tắt **Allow public access** cho các kênh Broadcast cũ sau khi kiểm tra các ứng dụng cùng dùng dự án. Phòng mới dùng kênh riêng theo thành viên và nhận thông báo Broadcast do máy chủ phát. Ứng dụng chỉ gửi số phiên bản. Realtime có thể thêm mã chuyển tin ngẫu nhiên. Các thiết bị lấy nội dung qua RPC có kiểm tra thành viên, trạng thái tin và danh sách chặn.
3. Chỉ định một tài khoản nhân sự. Vì email không được xác minh, hãy gặp trực tiếp chủ tài khoản để lấy đúng UUID. Thay phần giữ chỗ bằng UUID thực lấy từ Auth. Chỉ thực hiện các lệnh quản trị trong SQL Editor hoặc phiên quản trị tin cậy.

```sql
insert into buddy_community.moderators (account)
values ('<UUID của người điều hành>'::uuid)
on conflict do nothing;
```

4. Trên môi trường thử nghiệm, mở cổng bằng lệnh phía dưới. Dùng hai tài khoản học sinh và một tài khoản kiểm duyệt viên để thử gửi, duyệt, báo cáo, chặn và đình chỉ. Kiểm tra học sinh chỉ thấy tin của người khác sau khi duyệt, quyền phòng riêng và việc xóa dữ liệu của chính mình. Kiểm tra phiên ẩn danh chỉ truy cập đề tự học. Thử nhận cập nhật trên hai trình duyệt.
5. Kiểm tra lịch dọn dữ liệu. Migration đăng ký lịch hằng ngày nếu `pg_cron` đã bật. Nếu chưa có lịch, lên lịch chạy `select buddy_community.prune();` bằng tác vụ quản trị hằng ngày. Tin chờ duyệt giữ tối đa 7 ngày, tin khác 30 ngày và nhật ký điều hành 90 ngày tính đến lần dọn tiếp theo.
6. Sau khi có nhân sự trực và đã kiểm chứng các bước trên, quản trị viên có thể áp dụng các migration theo cùng thứ tự, gán quyền và mở dịch vụ trên dự án chính.

```sql
update buddy_community.settings set enabled = true where id;
```

Đặt `enabled = false` để đóng lại khi cần. Trang vẫn cung cấp đề tự học khi phòng đóng. Người điều hành có thể gỡ tin, ghim tài liệu bằng văn bản, xử lý báo cáo hoặc tạm ngừng tài khoản. Mọi tin mới chờ duyệt. Các tài khoản dùng biệt danh đã chọn sẵn. Phòng riêng yêu cầu quản trị viên tạo phòng và thêm lời mời trong bảng thành viên. Xem [quy trình kiểm thử](../KIEM-THU.md).

## Bảng xếp hạng, thư của thầy cô và ảnh bài làm

Tệp [`migrations/202612240001_streaks_and_letters.sql`](migrations/202612240001_streaks_and_letters.sql) chỉ thêm schema `buddy_class` và 13 hàm `fb_*`, không đổi bảng nào đang có. Bảng dữ liệu bật RLS, không có policy và không cấp quyền cho `anon` hay `authenticated`; mỗi hàm tự kiểm tra người gọi là học sinh hay thầy cô. Kiểm tra trên PostgreSQL trong bộ nhớ: `npm run test:community`. Cách dùng và cách gỡ một tên khỏi bảng nằm trong [README](../README.md#bảng-xếp-hạng-và-thư-của-thầy-cô).

Tệp [`migrations/202612240002_class_works.sql`](migrations/202612240002_class_works.sql) chạy sau tệp trên. Nó thêm bảng `buddy_class.works` (ảnh bài làm học sinh gửi thầy cô), 5 hàm `fb_work*` và `fb_class_works`, và thay hàm `fb_my_classes` bằng bản đếm thêm số ảnh. Ảnh nằm trong cơ sở dữ liệu, không nằm trong Supabase Storage, để mất hẳn ngay khi học sinh thu hồi, rời lớp hoặc bị xóa tài khoản. Chỉ nhận JPEG. Ảnh hết hạn sau 60 ngày, thư sau 90 ngày, và được xóa ở lần có người mở phần này tiếp theo. Bảng ngừng nhận khi tổng số ảnh chạm 200 MB (`buddy_class.full_up`).

Gỡ một ảnh không phù hợp khi thầy cô của lớp không gỡ được: `delete from buddy_class.works where id = '…';`. Tìm ảnh theo tên bài: `select w.id, w.title, w.sent_at, u.email from buddy_class.works w join auth.users u on u.id = w.student order by w.sent_at desc limit 50;`.

Gỡ toàn bộ (mất chuỗi ngày, bảng, thư và ảnh): `drop schema buddy_class cascade;` rồi xóa các hàm `public.fb_student_day`, `fb_board*`, `fb_class_*`, `fb_letter*`, `fb_work*` và `fb_my_classes`.
