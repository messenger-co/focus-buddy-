# Focus Buddy trong đề tài Popcorn Brain

Tài liệu này giải thích cho nhóm học sinh nghiên cứu cách ứng dụng hỗ trợ đề tài *“Nghiên cứu hiện tượng Popcorn Brain ở học sinh THCS và xây dựng mô hình can thiệp có ứng dụng trí tuệ nhân tạo (AI) nhằm cải thiện khả năng tập trung trong học tập”*. Tài liệu chỉ mô tả những gì phần mềm làm. Phương pháp nghiên cứu, cách chọn mẫu và cách đo của đề tài nằm trong báo cáo của nhóm.

## Nguyên tắc

- Popcorn Brain là một khái niệm hành vi để nghiên cứu, không phải chẩn đoán y khoa. Ứng dụng không xếp loại, không gắn nhãn và không so sánh học sinh.
- Dữ liệu nghiên cứu chỉ được ghi khi học sinh tự đánh dấu đồng ý. Dữ liệu nằm trên thiết bị của học sinh (khóa `focus-buddy-research-v1` trong `localStorage`) và không được gửi lên máy chủ.
- Học sinh vào trang bằng tài khoản hoặc với tư cách khách; thầy cô phải có tài khoản. Học sinh tham gia nghiên cứu nên dùng tài khoản riêng: mọi khách trên một máy dùng chung một hồ sơ, nên trên máy của trường hồ sơ nghiên cứu của nhiều em sẽ lẫn vào nhau. Trang nhắc điều này ở bước tham gia. Máy chủ giữ tên đăng nhập và tên gọi của học sinh; hồ sơ nghiên cứu chỉ mang mã ngẫu nhiên, không kèm hai thông tin này. Vì tên gọi nằm trên máy chủ, cần ghi rõ việc này trong Phiếu IVd trước khi học sinh tạo tài khoản. Học sinh có thể dùng tên gọi ngắn thay cho họ tên.
- Số phút “Máy đếm” trong nhật ký 7 ngày có thể đến từ ảnh chụp trang thời gian sử dụng của điện thoại, từ bộ đếm trên máy tính, hoặc do học sinh tự gõ. Bộ đếm trên máy tính chỉ chạy khi trang đang mở nên thường thấp hơn thực tế; khi báo cáo cần nói rõ điều này. Bản xuất chỉ giữ tổng số phút, không ghi nguồn.
- Bảng xếp hạng số ngày vào trang (`/#/bang-xep-hang`) là phần duy nhất dùng họ tên thật và lớp. Chỉ em nào tự ghi tên mới có trên bảng, và mọi người có tài khoản đều đọc được. Bảng không chứa kết quả nghiên cứu nào. Nếu báo cáo viết ứng dụng chỉ dùng mã ẩn danh và không yêu cầu thông tin cá nhân, cần sửa câu đó: điều này nay chỉ đúng với hồ sơ nghiên cứu.
- Học sinh có một mã tham gia ngẫu nhiên dạng `FB-XXXXXX` thay cho tên. Học sinh có thể rút khỏi nghiên cứu và xóa toàn bộ dữ liệu bất cứ lúc nào.
- Mỗi con số trên màn hình thuộc một trong ba loại, và luôn có nhãn: **đo được** (ứng dụng tự đo, ví dụ số phút làm việc), **tự báo cáo** (học sinh tự chấm hoặc tự ghi) và **do AI tạo** (nội dung do mô hình AI viết).
- Kết quả đã báo cáo của nhóm (7 tuần can thiệp kết hợp, 360 học sinh được theo dõi, chỉ số trung bình 2,63 → 3,86) là dữ liệu lịch sử. Trang “Giới thiệu dự án” trình bày riêng các số này và ghi rõ: đây là kết quả của can thiệp kết hợp, không thể quy riêng cho Focus Buddy, và không phải dữ liệu thu từ website. Dữ liệu mới trên website không được gộp vào các số này.
- Bản trải nghiệm trên trang “Giới thiệu dự án” chỉ dùng hồ sơ mô phỏng, có nhãn “DỮ LIỆU MÔ PHỎNG”. Bản này chạy hoàn toàn trên trình duyệt, không gọi AI và không lưu gì.

## Năm giai đoạn trong ứng dụng

| Giai đoạn | Trang | Dữ liệu ghi lại |
| --- | --- | --- |
| 1. Đánh giá ban đầu | `/#/nghien-cuu` | Bộ chỉ số Popcorn Brain (tự báo cáo) và Nhật ký Dấu chân số 7 ngày |
| 2. Chọn nhiệm vụ (1–2 phút) | `/#/tap-trung-vang` | Nhiệm vụ được chọn, ai chọn (gợi ý hay học sinh tự chọn), có dùng AI hay không |
| 3. 20 phút tập trung vàng | `/#/tap-trung-vang` | Số phút dự kiến, số phút làm việc, số phút tạm dừng, có kết thúc sớm không (đo được); tuần tham gia và các hỗ trợ đang bật (từ `fb-golden-1.3`); phiên gia đình có được tính không (từ `fb-golden-1.4`) |
| 4. Tự đánh giá và phản hồi | `/#/tap-trung-vang` | Thời gian cảm nhận (từ `fb-golden-1.2`), mức hoàn thành, số lần xao nhãng, trong đó số lần muốn cầm điện thoại (từ `fb-golden-1.1`), mức tập trung 1–5 (tự báo cáo); nguồn phản hồi (quy tắc hoặc AI) |
| 5. Theo dõi tiến bộ | `/#/nghien-cuu` | Không ghi thêm; chỉ tổng hợp và vẽ biểu đồ từ dữ liệu đã có |

## Bộ chỉ số Popcorn Brain

Năm tiêu chí, mỗi tiêu chí chấm từ 1 đến 5: duy trì chú ý; kiểm soát sao nhãng; đọc sâu và ghi nhớ; kiên trì hoàn thành nhiệm vụ; tự kiểm soát việc sử dụng thiết bị số.

- Chỉ số của một lần đánh giá = tổng điểm 5 tiêu chí ÷ 5, làm tròn 2 chữ số thập phân.
- Lần đánh giá đầu tiên là mốc ban đầu. Mức thay đổi = lần gần nhất − lần đầu.
- Ứng dụng không dùng ngưỡng phân loại và không hiển thị mô tả mức độ, vì nhóm chưa cung cấp mô tả mức độ đã kiểm định. Khi có mô tả chính thức, cần bổ sung kèm nguồn.

## Nhật ký Dấu chân số (7 ngày)

Mỗi dòng ghi: ngày, thiết bị hoặc ứng dụng, giờ bắt đầu, giờ kết thúc, thời lượng (ứng dụng tự tính), mục đích (học tập, liên lạc, giải trí), nhiệm vụ học tập, yếu tố gây xao nhãng, cách xử lý, mức hoàn thành. Mỗi ngày có thêm một ô tự đánh giá 1–5.

- Thời lượng = giờ kết thúc − giờ bắt đầu. Nếu giờ kết thúc nhỏ hơn giờ bắt đầu, phiên được tính qua nửa đêm.
- Tỷ lệ của một mục đích = số phút của mục đích đó ÷ tổng số phút đã ghi trong 7 ngày, làm tròn đến %.

## Cách chọn nhiệm vụ (giải thích được)

Ứng dụng xếp hạng mọi nhiệm vụ hợp với lớp của học sinh. Điểm của một nhiệm vụ là tổng các điểm cộng, trừ dưới đây. Màn hình hiển thị từng dòng cộng, trừ, nên học sinh và nhóm luôn thấy vì sao một nhiệm vụ được gợi ý.

| Quy tắc | Điểm |
| --- | --- |
| Rèn tiêu chí học sinh tự chấm thấp nhất | +3 |
| Rèn tiêu chí thấp thứ hai | +2 |
| Độ khó đúng mức hôm nay | +2 |
| Độ khó chênh 2 bậc so với mức hôm nay | −2 |
| Đã làm trong 3 phiên gần nhất | −3 |
| Cùng dạng với phiên trước | −1 |
| Thuộc bộ câu hỏi của nhóm nghiên cứu | +0,5 |

- Mức độ khó hôm nay: năng lượng Thấp, Vừa, Cao tương ứng độ khó 1, 2, 3. Nếu phiên trước dừng sớm hoặc chưa xong, giảm 1 bậc. Nếu hai phiên gần nhất đều hoàn thành, không dừng sớm và tự chấm tập trung từ 4 trở lên, tăng 1 bậc.
- Nếu 5 tiêu chí bằng nhau, không ưu tiên tiêu chí nào. Điểm bằng nhau thì nhiệm vụ học sinh làm ít lần hơn đứng trước (từ `fb-golden-1.7`, tính trên 100 phiên gần nhất), sau đó mới theo thứ tự trong ngân hàng nhiệm vụ.
- Bộ quy tắc chạy trên máy, nên vẫn dùng được khi mất mạng.
- Nút “Nhờ AI chọn bài” là tùy chọn. AI (`openai/gpt-oss-120b` qua Groq, gọi qua Supabase Edge Function) chỉ được chọn trong 6 nhiệm vụ điểm cao nhất và phải trả lời đúng định dạng JSON. Từ `fb-golden-1.7`, nếu học sinh ghi môn học, nhiệm vụ của môn đó được đưa vào 6 ứng viên trước, phần còn lại lấy theo điểm. Nếu trả lời sai định dạng, chọn nhiệm vụ ngoài danh sách, lỗi mạng hoặc quá 30 giây, ứng dụng giữ kết quả theo quy tắc.
- AI chỉ nhận: lớp, mức năng lượng, tên hai tiêu chí thấp nhất, dạng nhiệm vụ gần đây, môn học học sinh tự ghi (đã ẩn số điện thoại, email) và danh sách ứng viên. AI không nhận mã tham gia, biệt danh hay hồ sơ đã lưu.

Ngân hàng có 100 nhiệm vụ: 11 thử thách tình huống của nhóm nghiên cứu và 89 nhiệm vụ do trợ lý AI soạn (đọc hiểu, quan sát, ghi nhớ, tư duy, và học tập theo môn: Toán, Ngữ văn, Tiếng Anh, Khoa học tự nhiên, Lịch sử & Địa lí). 89 nhiệm vụ này hiện ghi “chờ nhóm nghiên cứu duyệt” trong ứng dụng. Mỗi nhiệm vụ đó có một đáp án tham khảo, cũng do AI soạn (`src/golden/answers.ts`); nhóm cần duyệt cả phần này. Nhóm cần duyệt nội dung và độ khó trước khi dùng trong đánh giá chính thức: 15 nhiệm vụ đầu ở `src/golden/taskBank.ts`, 74 nhiệm vụ thêm từ `fb-golden-1.7` ở `src/golden/missions.ts`.

Trang 20 phút gợi ý 6 nhiệm vụ mỗi ngày, mỗi dạng một nhiệm vụ và thêm một nhiệm vụ của dạng đến lượt. Sáu nhiệm vụ này giống nhau cho mọi học sinh, đổi lúc 0 giờ, không có nhiệm vụ độ khó 3 hay nhiệm vụ dành riêng cho lớp lớn. Nút “Chọn giúp em” bốc ngẫu nhiên trong cả ngân hàng, ưu tiên nhiệm vụ em chưa làm.

## Phản hồi sau phiên

- Phản hồi theo quy tắc luôn có. Mỗi câu ghi rõ dựa trên số liệu đo được, số liệu tự báo cáo hay hướng dẫn của nhiệm vụ.
- Góp ý của AI chỉ xuất hiện khi học sinh bấm yêu cầu, và luôn có nhãn “Do AI tạo”. AI nhận số phút đo được, phần tự báo cáo, tên nhiệm vụ và ghi chú suy nghĩ nếu học sinh viết (đã ẩn số điện thoại, email). Ghi chú suy nghĩ không được lưu vào hồ sơ nghiên cứu.

## Biểu đồ tiến bộ

Trang “Tiến trình” (`#/hanh-trinh`) mở bằng bảy ngày gần nhất: mỗi phiên 20 phút là một vòng, chạm vào một ngày để đọc ngày đó, lùi lại được từng tuần. Bên dưới là năm câu hỏi, mỗi câu trả lời bằng một dòng tính từ số liệu em đã ghi: xao nhãng (trung bình các phiên đầu so với các phiên gần nhất), muốn cầm điện thoại theo tuần, năm tiêu chí tự chấm lần đầu so với lần gần nhất, số phút theo mục đích trong 7 ngày, và nhật ký so với số máy đo được. Câu nào chưa có số liệu thì chỉ ra việc cần làm trước. Công thức và bảng số nằm trong phần “Cách tính và bảng số liệu” của từng câu. Đây là số liệu tự ghi của một học sinh nên trang không kết luận về hiệu quả của Focus Buddy. Các công thức:

- So xao nhãng = trung bình số lần xao nhãng của các phiên đầu so với các phiên gần nhất, mỗi bên ba phiên khi đã có từ sáu phiên trở lên, ít hơn thì chia đôi. Trang không so khi mới có một phiên.
- Tỷ lệ hoàn thành = số phiên “hoàn thành” ÷ tổng số phiên, làm tròn đến %.
- Phút làm việc, số lần xao nhãng, mức tập trung trung bình = tổng ÷ số phiên, làm tròn 1 chữ số thập phân.
- Lề đếm vạch (từ `fb-golden-1.1`): phiếu nhiệm vụ có hai dòng "Muốn cầm điện thoại" và "Nghĩ sang việc khác". Trong phiên, học sinh gạch một vạch mỗi lần thấy muốn. Khi tự đánh giá, số lần xao nhãng là tổng vạch của hai dòng; số lần muốn cầm điện thoại là số vạch của dòng đầu và không vượt quá số lần xao nhãng.
- Không đếm ngược (từ `fb-golden-1.2`): trong phiên, màn hình, thanh trên cùng và tiêu đề tab không hiện số phút. Ứng dụng vẫn đo thời gian thật và tự dừng ở phút 20. Khi tự đánh giá, học sinh đoán phiên dài bao nhiêu phút (1–180, có thể bỏ qua) trước khi xem số phút đo được; sau đó hai số được đặt cạnh nhau. Ứng dụng không chấm điểm hay diễn giải độ chênh.
- Buddy rút lui (từ `fb-golden-1.3`): tuần 1 bắt đầu từ ngày của phiên Giờ vàng đầu tiên; tuần = phần nguyên của (số ngày từ ngày đó) ÷ 7, cộng 1. Ba hỗ trợ tắt dần theo lịch: từ tuần 3 Buddy thôi nhắc chuẩn bị và hướng dẫn Không làm phiền thu gọn; từ tuần 5 ứng dụng thôi canh giờ (học sinh tự canh 20 phút bằng đồng hồ thật rồi bấm "Em đã xong"; ứng dụng chỉ đếm lên, không báo hết giờ, và tự dừng ở phút 40 nếu học sinh không bấm); từ tuần 7 ứng dụng thôi đề xuất nhiệm vụ (danh sách xếp theo dạng bài và tên, gợi ý chỉ hiện khi học sinh bấm xem). Lịch hiện đầy đủ ở bước 1; học sinh bật lại hoặc tắt sớm hỗ trợ nào cũng được. Mỗi phiên ghi tuần tham gia và các hỗ trợ đang bật lúc bắt đầu.
- Con canh giờ cho bố mẹ (từ `fb-golden-1.4`, không bắt buộc): ở bước chuẩn bị, học sinh tạo mã 4 số; bố mẹ nhập mã ở trang "Giờ vàng cùng con" (`/#/ba-nha-dong-hanh/gio-vang-cung-con`) trên máy của bố mẹ. Máy của học sinh là đồng hồ chung; trang của bố mẹ không đếm giờ, chỉ cho biết con đang chuẩn bị, đang làm hay đã xong. Hai máy chỉ chia sẻ vai (con hay bố mẹ), bước của phiên, bố mẹ đã sẵn sàng chưa và câu trả lời của bố mẹ, qua presence của Supabase Realtime (không ghi vào cơ sở dữ liệu, không có tên hay nội dung bài). Phiên là phiên gia đình khi có máy của bố mẹ trong phòng trước lúc bắt đầu. Phiên gia đình được tính ("both-done") khi học sinh làm đủ phiên (không kết thúc sớm) và bố mẹ bấm "Không, bố mẹ đã xong", không máy bố mẹ nào báo "Có cầm máy" hay dừng sớm; ngược lại là "not-both". Kết quả được chốt lúc học sinh bấm "Xem phản hồi".
- Giấy và màn hình (từ `fb-golden-1.5`): trang Giờ vàng hiện hai con số cho hôm nay và 7 ngày qua. Phút trên giấy = tổng số phút đồng hồ chạy của các phiên Giờ vàng và các phiên đếm ngược ở trang 20 phút đã chọn nhiệm vụ trên giấy, trên máy này (phiên tự canh giờ tính tối đa 40 phút). Phút trên màn hình = thời gian trang Focus Buddy hiện trên màn hình, cửa sổ đang được chọn, không có phiên trên giấy nào đang chạy, và học sinh có chạm, gõ, cuộn hoặc di chuột trong 2 phút gần nhất; mỗi lần cộng tối đa 30 giây. Số này chỉ lưu trên máy (giữ 30 ngày), không vào hồ sơ nghiên cứu và không xuất ra tệp.
- Dừng giữa câu (từ `fb-golden-1.6`): phiếu nhiệm vụ và màn hình phiên dặn em dừng bút ngay khi hết giờ, kể cả đang giữa câu. Sau phiên, em gõ lại mấy chữ đầu của câu đang dở (tối đa 120 ký tự, có thể bỏ qua). Phiên sau, trang chủ, trang 20 phút và bước 1 của phiên 5 bước mở ra đúng câu đó kèm nút viết tiếp cùng một bài. Cơ sở: tổng hợp của Ghibellini và Meier (2025, doi 10.1057/s41599-025-05000-w) thấy người ta có xu hướng chung là quay lại việc đang làm dở, và không thấy việc làm dở được nhớ lâu hơn; vì vậy ứng dụng chỉ nói “viết tiếp”, không nói “nhớ lâu hơn”. Nghiên cứu đó không đo học sinh THCS hay Focus Buddy. Ứng dụng giữ một câu gần nhất ở `focus-buddy-open-line-v1` trên máy này (có trong bản sao lưu cục bộ). Câu này không vào hồ sơ nghiên cứu, tệp xuất hay mã QR và không gửi cho AI.
- Trang 20 phút (`#/tap-trung-vang`) có khu “Phiên 5 bước của đề tài” ngay dưới tiêu đề: nút vào phiên 5 bước và bảy ô cho Dừng giữa câu, Đếm cơn thèm, Buddy rút lui, Giấu đồng hồ, Con canh giờ cho bố mẹ, Giấy và màn hình, Nộp bằng mã QR. Mỗi ô đọc số liệu của học sinh trên máy này (không gửi đi đâu) và dẫn tới đúng chỗ: đường cong ở `#/hanh-trinh#duong-cong-con-them`, mã QR ở `#/nghien-cuu#nop-ma-qr`. Khu này ẩn khi đang chạy phiên.
- Phiên tự canh giờ: số phút dự kiến vẫn là 20; số phút làm việc tính từ lúc bắt đầu đến lúc bấm "Em đã xong", trừ lúc tạm dừng, tối đa 40; bấm trước phút 19,5 được ghi là kết thúc sớm. Khi học sinh chọn đúng nhiệm vụ mà quy tắc sẽ gợi ý nhưng chưa xem gợi ý, "ai chọn" được ghi là học sinh tự chọn.
- Đường cong cơn thèm điện thoại theo tuần = tổng số lần muốn cầm điện thoại ÷ số phiên có đếm trong tuần, làm tròn 1 chữ số thập phân. Phiên lưu trước `fb-golden-1.1` không có câu hỏi này nên được bỏ ra khỏi phép chia, không tính là 0.

Biểu đồ giúp học sinh tự theo dõi. Biểu đồ không chứng minh hiệu quả của can thiệp, vì dữ liệu trên website không có nhóm đối chứng.

## Xuất dữ liệu

Trong “Hồ sơ nghiên cứu”, mục “Dữ liệu của em” (`#/nghien-cuu#du-lieu`), học sinh chọn “Tệp bảng tính (CSV)” hoặc “Tệp đầy đủ (JSON)” rồi tự gửi tệp cho thầy cô phụ trách. Hai tệp này cũng có trong mục “Nộp cho thầy cô”.

- Tệp chỉ có mã tham gia, không có tên. Số điện thoại và email trong các ô ghi chú được thay bằng `[đã ẩn]`.
- CSV có một dòng cho mỗi bản ghi, cột `record_type` cho biết loại: `assessment`, `usage`, `day_rating`, `golden_session`. Cột `version` ghi phiên bản công cụ. Tệp có BOM để Excel đọc đúng tiếng Việt. Các ô bắt đầu bằng `=`, `+`, `-`, `@` được thêm dấu `'` để bảng tính không chạy công thức.
- Golden session có thêm cột `phone_urge_count` (để trống ở bản ghi `fb-golden-1.0`) và `felt_min` (để trống ở bản ghi trước `fb-golden-1.2` hoặc khi học sinh bỏ qua).
- Từ `fb-golden-1.4` có thêm `family_session` (`both-done`, `not-both`, hoặc trống khi không có bố mẹ trong phòng hay bản ghi trước 1.4). Không cột nào chứa thông tin về bố mẹ ngoài kết quả này.
- Từ `fb-golden-1.3` có thêm `support_week` (tuần tham gia) và `supports_on` (các hỗ trợ đang bật lúc bắt đầu, nối bằng `|`: `reminder`, `clock`, `suggestion`; rỗng nghĩa là không còn hỗ trợ nào). Cả hai để trống ở bản ghi trước 1.3.
- Phiên bản hiện tại: can thiệp `fb-golden-2.4` (2.4 thêm lời mời và lời nhắn của người quản lý, hiện trên mọi trang; 2.3 thêm việc chăm Buddy: mỗi phiên trọn vẹn làm Buddy khỏe lên và cho một lượt chăm; 2.2 thêm câu chuyện bảy tập “Quả chuông không người kéo”, mỗi tập một câu đố giải trên giấy trong một phiên, xong phiên trọn vẹn thì tập sau mở, và bức tranh của lớp, mỗi phiên trọn vẹn thắp thêm đèn; 2.1 thêm hướng dẫn cách làm cho cả 100 nhiệm vụ, xem được trong phiên và khi dừng sớm; 2.0 thêm bảy cánh cửa mở bằng phiên trọn vẹn, chỉ mở đáp án sau đủ 20 phút, hỏi lại khi học sinh rời trang giữa phiên, và không tính phần giờ thêm vào do chỉnh đồng hồ của máy; 1.9 giữ màn hình sáng suốt phiên và để chuông hết giờ kêu ba lượt; phiên đã đủ 20 phút không còn bị hủy khi điện thoại tự khóa rồi mở lại; 1.8 tự hiện đáp án sau phiên và thêm đáp án tham khảo cho 89 nhiệm vụ; 1.7 thêm 74 nhiệm vụ, ưu tiên nhiệm vụ ít làm khi điểm bằng nhau, đưa nhiệm vụ theo môn vào danh sách của AI; 1.6 dặn dừng bút giữa câu và để dành câu đó cho phiên sau; 1.5 hiện phút trên giấy cạnh phút trên màn hình; 1.4 thêm phiên gia đình với mã 4 số; 1.3 thêm lịch Buddy rút lui và phiên tự canh giờ; 1.2 bỏ đếm ngược và hỏi thời gian cảm nhận; 1.1 thêm lề đếm vạch và câu hỏi số lần muốn cầm điện thoại; 1.0 chưa có), bộ chỉ số `popcorn-index-5c-1to5`, nhật ký `dau-chan-so-7d-1.0`. Khi đổi nhiệm vụ, quy tắc hoặc câu hỏi, cần tăng số phiên bản trong `src/research/store.ts` để phân biệt kết quả giữa các phiên bản.

## Nộp tóm tắt bằng mã QR

Cuối đợt, học sinh có thể nộp một bản tóm tắt ẩn danh bằng mã QR thay cho tệp. Học sinh và thầy cô vào trang như bình thường; bản tóm tắt không mang tên, tên đăng nhập hay email. Điện thoại dùng để quét cũng cần đăng nhập một lần bằng tài khoản thầy cô.

- Mã QR chứa một đường link tới trang Gộp mã QR, với bản tóm tắt nằm trong tham số `m`. Thầy cô có thể quét bằng camera điện thoại hoặc Zalo: trang mở ra, cộng em đó vào lớp, rồi hiện kết quả bằng câu chữ dễ hiểu (`src/research/plainSummary.ts`). Lần mở trang đầu tiên cần mạng; sau đó trang chạy được khi không có mạng. Trình quét trong trang vẫn đọc được cả link lẫn mã `FBS1` cũ.

- Học sinh: trong “Hồ sơ nghiên cứu”, mở mục “Nộp cho thầy cô” (`#/nghien-cuu#nop-ma-qr`). Mã hiện ngay, nhưng chỉ khi học sinh đã đồng ý tham gia và đã xác nhận Phiếu IVd. Bên cạnh mã là đúng những câu thầy cô sẽ đọc. Mục “Mã này chứa gì?” liệt kê bằng lời mọi thứ trong mã.
- Thầy cô: mở `/#/nghien-cuu/gop-ma-qr` trên máy của thầy cô, bấm “Bật camera để quét”, hoặc chụp, chọn ảnh mã QR. Chạm vào mã của một học sinh trong mục “Kết quả từng em” để đọc kết quả viết bằng lời. Mỗi mã được cộng ngay vào số liệu của lớp và lưu trong trình duyệt của máy đó (khóa `focus-buddy-class-summaries-v1`). Camera chỉ dùng để đọc mã; khung hình không được lưu hay gửi đi. Quét lại cùng mã tham gia sẽ thay bản cũ, không cộng hai lần. Nút “Tải CSV của lớp” tạo một dòng cho mỗi học sinh.
- Mã (định dạng `FBS1`) chứa: mã tham gia; phiên bản can thiệp; số lần đánh giá và điểm 5 tiêu chí của lần đầu và lần gần nhất; đáp án A–D và điểm bài kiểm tra của hai lần khảo sát, câu trả lời về chatbot; tổng của các phiên 20 phút (số phiên, phiên trọn vẹn, phiên tự báo hoàn thành, phiên dừng sớm, phút tập trung, lần sao nhãng, điểm tự đánh giá, số phiên có đếm và lần muốn cầm điện thoại, phiên gia đình được tính) và các tổng đó theo từng tuần; số ngày ghi nhật ký và số phút theo mục đích; số thử thách 24 giờ đã ghi và đã hoàn thành; số phiếu đọc sâu và số phút đọc; bản cam kết và nội quy đã ký hay chưa; số công cụ quản lý thời gian. Mã không có tên, ghi chú, nội dung sách, ngày giờ của từng phiên hay từng lần ghi.
- Mã gửi tổng chứ không gửi trung bình, nên trung bình của lớp tính đúng: số “mỗi phiên” = tổng của lớp ÷ số phiên của lớp. Bộ chỉ số so lần đầu với lần gần nhất của những em có ít nhất 2 lần đánh giá. Tuần 1 của mỗi em bắt đầu từ ngày phiên đầu tiên của em.
- Máy thầy cô từ chối mọi mã sai định dạng hoặc tự mâu thuẫn (ví dụ tổng theo tuần khác tổng chung). Khi đổi bộ chỉ số, phiếu khảo sát hoặc các trường trong mã, cần tăng `SUMMARY_FORMAT` trong `src/research/classSummary.ts`.
- CSV của lớp có các cột `participant_code`, `scanned_at`, `intervention_version`, `summary_format`, `assessments`, `baseline_*` và `latest_*` (5 tiêu chí), `pre_*` và `post_*` (4 câu hỏi), `pre_quiz`, `post_quiz`, `chatbot_helpful`, các cột tổng `golden_*`, `golden_weeks` (mỗi tuần là “số phiên,trọn vẹn,bị sao nhãng,phiên có đếm,lần muốn cầm điện thoại”, các tuần nối bằng `/`), `journal_*`, `detox_*`, `reading_*`, `pledge_signed`, `rules_signed`, `screen_tools`.

## Công cụ ngoài hồ sơ nghiên cứu

Các công cụ dưới đây giúp học sinh trong ngày, nhưng không ghi vào hồ sơ nghiên cứu, tệp xuất hay mã QR. Chúng không thay đổi phiên 20 phút, nên không cần tăng `INTERVENTION_VERSION`. Riêng bảy cánh cửa và việc chăm Buddy gắn với phiên trọn vẹn nên được ghi trong phiên bản can thiệp.

- Bảy cánh cửa (`/#/cua-bi-mat`, `src/doors/`): bảy lỗ khóa nằm trong hình vẽ của bảy trang. Sau mỗi cửa là một phép thử một phút mà học sinh làm với chính mắt và sự chú ý của mình (đếm và bỏ sót, đoán 15 giây, đổi việc, màu và chữ, tìm chỗ thay đổi, điểm mù, nhìn lâu), kèm giải thích và nguồn. Chìa đầu tiên được tặng, sau đó mỗi phiên 20 phút trọn vẹn cho một chìa. Có đúng bảy cửa và một cửa cuối, không có bảng tin vô tận, không có phần thưởng ngẫu nhiên. Kết quả nằm trên máy, không vào tệp xuất hay mã QR, và không phải bài đo năng lực. Tài khoản thầy cô thấy mọi cửa đều mở, cùng chỗ giấu của từng lỗ khóa.

- Chăm Buddy (`/#/cham-buddy`, `src/care/`): Buddy có ba thanh là No bụng, Tò mò và Thư thái. Mỗi phiên 20 phút trọn vẹn nâng cả ba thanh thêm 8 điểm và cho một lượt chăm; một lượt nâng thanh em chọn thêm 34 điểm. Mỗi ngày các thanh hạ 7 điểm nhưng không xuống dưới 25: Buddy chỉ ngái ngủ, không ốm, không trách, và trang không nhắc tới những ngày em nghỉ. Khoảng ba phiên một tuần là đủ để Buddy khỏe. Buddy có 12 cấp tính theo tổng số phiên trọn vẹn, cấp cuối ở 66 phiên; mỗi cấp thêm một món đồ trong phòng và một thứ để mặc, báo trước, không ngẫu nhiên, và không bao giờ mất đi. Các con số này là luật chơi do trợ lý AI đặt, không đo sức khỏe hay khả năng tập trung của em. Chúng nằm trên máy (`focus-buddy-care-v1`), không vào tệp xuất hay mã QR.

- Bảng tin có điểm dừng (trang chủ, `src/feed/feed.ts`): mỗi ngày đúng 5 thẻ rồi một thẻ “Hết”, đổi thẻ lúc 0 giờ theo giờ Việt Nam. Thẻ chỉ trích những gì ứng dụng đã có: số phiên 7 ngày qua trong hồ sơ của em, một tỉ lệ trong báo cáo của nhóm, một nhiệm vụ luyện tập trong ngân hàng nhiệm vụ, một tình huống của 20 phút thử thách và một điều trong Quy tắc gia đình số. Khi em xem đến thẻ cuối, trình duyệt nhớ ngày đó (`focus-buddy-feed-seen-v1`) và thu bảng tin lại tới hôm sau.
- 90 giây với cơn muốn lướt (`/#/con-them-90-giay`, `src/feed/urge.ts`): em tự chấm cơn muốn lướt từ 1 đến 10, ở lại với nó tối đa 90 giây theo 6 lời nhắc, rồi chấm lại. 90 giây là thời lượng bài tập chọn, không phải một ngưỡng khoa học; đường sóng chỉ là hình minh họa. Trình duyệt giữ 60 lần gần nhất (`focus-buddy-urge-sos-v1`) để em tự xem lại, và em có thể xoá.
- Thư gửi em của 7 tuần sau (`/#/thu-7-tuan`, `src/feed/letter.ts`): em viết thư, thư được niêm phong 49 ngày (7 tuần của đợt tác động) kèm số liệu của em hôm đó (chỉ số lần tự đánh giá gần nhất, số phiên và số phút tập trung). Khi mở, hai cột số liệu đặt cạnh nhau để em tự nhìn lại. Thư lưu ở `focus-buddy-letters-v1`, không mã hoá: ai dùng chung máy cũng mở được. Khi thư còn niêm phong, trang hiện một thanh từ ngày viết thư đến ngày mở thư, kèm một câu: đã qua bao nhiêu trên 49 ngày, và từ hôm viết thư em đã làm phiên 20 phút vào bao nhiêu ngày (theo hồ sơ trên máy).
- Đáp án và bộ sưu tập bài làm (trang 20 phút, `src/work/`): hết phiên, đáp án tự mở ra (thử thách tình huống hiện tiêu chí của nhóm; nhiệm vụ của ứng dụng hiện đáp án tham khảo do AI soạn, có ghi rõ là chưa duyệt) và em thêm ảnh trang giấy vào bộ sưu tập. Ảnh được thu nhỏ rồi lưu trong trình duyệt của máy này theo từng tài khoản (tối đa 60 ảnh), không vào hồ sơ nghiên cứu hay bản sao lưu. Ảnh chỉ rời máy khi em tự bấm “Gửi cho …”: khi đó máy chủ giữ một bản cùng tên bài, chỉ thầy cô của lớp mở được, em thu hồi được, và bản đó hết hạn sau 60 ngày. Chữ viết tay và tên trên trang giấy có thể cho biết em là ai, nên cần ghi việc này trong Phiếu IVd. Không dùng ảnh làm dữ liệu nghiên cứu khi chưa có sự đồng ý riêng, và không ghép ảnh với mã tham gia. Trong phiên 5 bước, đáp án và nút thêm vào bộ sưu tập chỉ hiện ở bước 5, sau khi em đã tự đánh giá, để đáp án không làm lệch phần tự chấm. Phiên dừng trước giờ vẫn mở được phần này nhưng không được tính.
- Nhắc giờ đi ngủ (mọi trang, `src/feed/bedtime.ts`): từ 22:00 đến 05:00 theo giờ Việt Nam, ứng dụng trích một điều trong Quy tắc gia đình số: “Không sử dụng thiết bị điện tử trước giờ đi ngủ.” Lời nhắc không hiện khi đang có phiên tập trung. Bấm “Đã hiểu” thì ẩn tới đêm sau; trình duyệt chỉ nhớ đêm đã ẩn (`focus-buddy-bedtime-dismissed-v1`).

- Một đêm làm bảng tin (`/#/mot-dem-lam-bang-tin`, `src/feed/nam.ts`): trong 6 lượt, em chọn đoạn phim cho Nam, một bạn tưởng tượng định ngủ lúc 22:00, rồi xem lại mình vừa dùng những chiêu nào và cách gỡ từng chiêu trên máy của mình. Sáu chiêu ứng với sáu cách giữ người dùng mà Montag, Lachmann, Herrlich và Zweig (2019, doi 10.3390/ijerph16142612) tổng hợp: nội dung nối nhau không hết, tiếc thứ đã gây dựng, áp lực từ bạn bè, đưa thứ người dùng thích, phần thưởng từ lượt thích, và chuyện còn dở. Nhóm tác giả viết rằng rất khó biết riêng từng cách mạnh tới đâu, nên trang không xếp hạng chiêu và không chấm điểm em. Các đoạn phim và số phút là chuyện kể, không phải số đo. Trang không lưu lựa chọn nào.

Các khoá `focus-buddy-urge-sos-v1`, `focus-buddy-letters-v1`, `focus-buddy-doors-v1`, `focus-buddy-case-v1` và `focus-buddy-care-v1` có trong bản sao lưu cục bộ của ứng dụng.

## Hạn chế cần nêu trong báo cáo

- Chỉ số, số lần xao nhãng, số lần muốn cầm điện thoại và mức hoàn thành là tự báo cáo, có thể thiên lệch. Học sinh có thể quên gạch vạch.
- Thời gian cảm nhận là ước lượng chủ quan, có thể bị ảnh hưởng vì học sinh biết phiên dài 20 phút hoặc đã nhìn đồng hồ khác. Không dùng nó để đo mức tập trung.
- Đồng hồ đo thời gian, không đo được sự chú ý. Ứng dụng không kiểm tra được học sinh đã bật Không làm phiền hay chưa.
- Lịch rút lui thay đổi cách làm phiên theo tuần, nên so sánh tuần đầu với tuần sau là so sánh hai điều kiện khác nhau, không chỉ là tiến bộ của học sinh. Cần đọc kèm `supports_on`.
- Từ `fb-golden-1.6`, học sinh được dặn dừng bút giữa câu, nên có thể tự chấm “một phần” nhiều hơn dù lượng bài làm như cũ. Không so mức hoàn thành của bản ghi từ 1.6 với bản ghi trước đó như cùng một điều kiện; cần đọc kèm cột `version`.
- Phiên tự canh giờ bị ứng dụng dừng ở phút 40 được ghi 40 phút làm việc, có thể dài hơn thời gian học sinh thật sự làm (học sinh quên bấm "Em đã xong"). Phiên có `focused_min` = 40 và không có `clock` trong `supports_on` nên được xem là phiên bị dừng tự động.
- Câu trả lời của bố mẹ về việc cầm máy là tự báo cáo. Nếu bố mẹ bấm xong sau khi học sinh đã lưu tự đánh giá, phiên vẫn ghi `not-both`. Phòng gia đình cần mạng; mã 4 số có thể bị đoán, nên màn hình của học sinh hiện số máy của bố mẹ trong phòng và có nút đổi mã.
- Phút trên màn hình chỉ là ước lượng thời gian dùng Focus Buddy trên một máy: không thấy các ứng dụng hay máy khác, và có thể tính cả lúc học sinh đọc mà không nhìn (tối đa 2 phút sau thao tác cuối). Không dùng nó thay cho thời gian dùng thiết bị.
- Mã QR là ảnh chụp số liệu lúc hiện mã; nếu học sinh làm thêm sau đó thì cần quét lại. Ai nhìn thấy mã cũng đọc được các con số trong đó, nên học sinh chỉ hiện mã khi thầy cô quét. Máy thầy cô không kiểm tra được mã có thật do Focus Buddy tạo hay không: mã chỉ bị từ chối khi sai định dạng hoặc tự mâu thuẫn.
- Dữ liệu trên website không có nhóm đối chứng, nên không chứng minh được hiệu quả.
- 89 nhiệm vụ do AI soạn và độ khó của chúng chưa được nhóm kiểm định.
- Góp ý của AI có thể sai. Dữ liệu trong trình duyệt có thể mất nếu xóa bộ nhớ trình duyệt; nên xuất tệp định kỳ.
- Từ `fb-golden-1.8`, học sinh thấy đáp án ngay sau phiên. Điều này có thể giúp phiên sau làm tốt hơn, nên khi so sánh các phiên cần tách theo phiên bản can thiệp ghi trong hồ sơ.
- Trước `fb-golden-1.9`, một phiên trên trang đồng hồ đã đủ 20 phút có thể không được tính, nếu điện thoại tự khóa rồi thoát toàn màn hình lúc mở lại. Số phiên ghi bằng các bản trước vì vậy có thể thấp hơn thực tế.
- Từ `fb-golden-2.0`, mỗi phiên trọn vẹn cho học sinh một chiếc chìa để mở một phép thử giấu trong trang (bảy cánh cửa). Đây là một phần thưởng, nên số phiên có thể tăng vì tò mò chứ không chỉ vì muốn tập trung, và có thể giảm lại khi đã mở hết cửa. Không gộp số phiên trước và sau 2.0.
- Từ `fb-golden-2.3`, mỗi phiên trọn vẹn làm Buddy khỏe lên, cho một lượt chăm và dần đưa Buddy lên cấp. Đây cũng là một phần thưởng, nên số phiên có thể tăng vì muốn chăm Buddy chứ không chỉ vì muốn tập trung. Không gộp số phiên trước và sau 2.3.
- Từ `fb-golden-2.4`, người quản lý trang thấy ai đang mở trang nào, mời được họ vào một phiên 20 phút, câu chuyện hoặc một phòng thảo luận, nhắn một lời cho cả trang, và xếp học sinh vào lớp (`src/site/`, `supabase/migrations/202701020001_site_and_talk.sql`). Trong phiên đang chạy, chỉ lời nhắn cho cả trang hiện ra, không có tiếng; lời mời đợi tới hết phiên. Một phiên bắt đầu vì được mời khác với một phiên em tự bắt đầu, và bản ghi không phân biệt hai loại này. Khi phân tích cần ghi lại ngày nào có lời mời, và không gộp số phiên trước và sau 2.4. Máy chủ giữ trang đang mở của mỗi người tới 10 phút sau khi họ rời đi; thông tin này không vào hồ sơ nghiên cứu, tệp xuất hay mã QR.
- Bức tranh của lớp (`src/together/`, `supabase/migrations/202612280001_class_lights.sql`) chỉ có khi học sinh có tài khoản và đã vào lớp. Máy chủ giữ giờ bắt đầu của phiên đang chạy (xóa khi hết phiên) và ngày giờ của mỗi phiên trọn vẹn; không giữ nhiệm vụ, số lần xao nhãng hay điểm tự chấm. Học sinh thấy tổng của cả lớp và số của mình, không thấy số của bạn khác. Mục tiêu chung có thể làm tăng số phiên vì muốn góp cho lớp, nên khi so các lớp cần ghi lớp nào có dùng tranh.
- Câu chuyện bảy tập (`/#/vu-an`, `src/case/`) do trợ lý AI soạn, trường và nhân vật là hư cấu, nhóm chưa kiểm định. Bảy câu đố nằm ngoài 100 nhiệm vụ và chỉ chạy với đồng hồ tự bấm giờ, nên không có trong bản ghi 20 phút tập trung vàng của Hồ sơ. Mỗi câu đố có đúng một đáp án: `src/case/case.test.tsx` thử hết mọi khả năng. Câu chuyện là một lí do quay lại, có thể làm tăng số phiên vì tò mò; khi so số phiên giữa các phiên bản cần tính tới điều này.
- Hướng dẫn cách làm (`src/golden/guides.ts`) do trợ lý AI soạn và nhóm chưa kiểm định. Mỗi nhiệm vụ có cách bắt đầu, một dòng mẫu và cách gỡ khi bí; thử thách tình huống có gợi ý cho từng câu. Hướng dẫn không chứa đáp án. Học sinh có thể cầm máy lên giữa phiên để xem, nên từ 2.1 không coi mỗi lần nhìn màn hình là xao nhãng.
- Bấm nhanh bảy lần vào đồng hồ sẽ kết thúc phiên và mở đáp án, dùng để trình bày trang. Phiên đó không được tính và không cho chìa.
- Khi học sinh rời trang giữa phiên quá 20 giây, ứng dụng không biết các em làm gì mà chỉ hỏi và tin câu trả lời. Trên máy không giữ được màn hình sáng thì ứng dụng không hỏi, vì màn hình có thể tự tắt.
- Khảo sát lần 2 làm trước tuần thứ 6 phải xác nhận là thầy cô bảo làm. Khi phân tích nên bỏ các cặp khảo sát cách nhau quá ngắn.

## Kiểm tra thủ công trước khi dùng với học sinh

1. Mở `/#/nghien-cuu`, đánh dấu đồng ý, chấm bộ chỉ số, ghi vài dòng nhật ký rồi tải lại trang. Dữ liệu phải còn.
2. Mở `/#/tap-trung-vang`. Đổi lớp, năng lượng và kiểm tra danh sách lý do cộng, trừ điểm.
3. Bấm “Nhờ AI chọn bài” khi có mạng (cần Edge Function `chat` đã triển khai). Tắt mạng rồi thử lại: ứng dụng phải giữ gợi ý theo quy tắc.
4. Đánh dấu đủ 4 mục chuẩn bị, bắt đầu 20 phút, chuyển sang thẻ khác vài phút rồi quay lại. Đồng hồ phải tính đúng thời gian đã trôi.
5. Kết thúc sớm, tự đánh giá, xem phản hồi. Mở lại “Hồ sơ nghiên cứu” và kiểm tra phiên mới trong “Các phiên 20 phút đã lưu” và ở trang “Tiến trình”.
6. Xuất CSV, mở bằng Excel hoặc Google Trang tính, kiểm tra tiếng Việt và mã tham gia.
7. Bấm “Rút khỏi nghiên cứu”. Toàn bộ hồ sơ phải bị xóa.
8. Mở `/#/gioi-thieu-du-an`, thử ba hồ sơ mô phỏng khi tắt mạng.
9. Chụp một trang giấy sau phiên, gửi cho thầy cô, mở trang **Bài làm** của lớp bằng tài khoản thầy cô rồi thu hồi trên máy học sinh: ảnh phải mất ở phía thầy cô.
10. Trên máy học sinh đã xác nhận Phiếu IVd, mở mục “Nộp cho thầy cô”. Trên máy khác, mở `/#/nghien-cuu/gop-ma-qr`, tắt mạng rồi quét mã: lớp phải có 1 em. Quét lại phải báo “số liệu không đổi”.

## Triển khai và quay lui

- Triển khai: khi thay đổi được hợp nhất vào `main`, workflow “Triển khai GitHub Pages” chạy kiểm thử, tạo bản dựng và xuất bản trang. Phần này không đổi cơ sở dữ liệu Supabase và không đổi Edge Function.
- Quay lui toàn bộ: trên `main`, chạy `git revert -m 1 <mã commit hợp nhất>` rồi đẩy lên. Workflow sẽ xuất bản lại bản trước.
- Quay lui một phần: mỗi tính năng là một commit riêng (hồ sơ nghiên cứu, 20 phút tập trung vàng, biểu đồ, trang dự án, thanh điều hướng, trang chủ), có thể `git revert <mã commit>` từng cái.
- Quay lui không xóa dữ liệu trên thiết bị học sinh. Bản cũ chỉ bỏ qua các khóa `focus-buddy-research-v1` và `focus-buddy-golden-flow-v1`.
