/**
 * How to do each task, for whoever is not through with it: the answer waits for the end of the 20
 * minutes, but nobody should sit in front of an empty page. A guide never gives the answer away.
 * Written by the AI assistant like the tasks themselves, and like them not yet reviewed by the team.
 */
export type Guide =
  /** One of the app's own tasks: the first two minutes, one line done as a sample, and what to do when stuck. */
  | { begin: string; model: string; stuck: string }
  /** A scenario of the team: a hint for each of its five questions. */
  | { hints: readonly string[] };

const how = (begin: string, model: string, stuck: string): Guide => ({ begin, model, stuck });
const hints = (...list: string[]): Guide => ({ hints: list });

/** For a task that the student has set themselves. */
export const OWN_TASK = how(
  "Viết ra một dòng: làm xong thì trên giấy có gì? Rồi chia việc thành ba phần.",
  "“Xong: năm câu trả lời của bài 12. Phần 1 đọc, phần 2 viết nháp, phần 3 chép lại.”",
  "Làm phần dễ nhất trước. Chỗ nào chưa biết thì đánh dấu hỏi rồi đi tiếp, lát nữa quay lại.",
);

export const GUIDES: Record<string, Guide> = {
  // ---------- Reading ----------
  "doc-y-chinh": how(
    "Đọc tên bài và các đề mục trước, rồi mới đọc từng đoạn. Mỗi đoạn chỉ gạch một, hai từ mà thiếu nó thì câu mất nghĩa.",
    "“Rừng ngập mặn giữ đất ven biển vì rễ cây cản sóng.” Một ý có đủ: cái gì, làm gì, vì sao.",
    "Gấp sách mà không viết được thì nhìn lại mấy từ đã gạch, kể thành tiếng rồi chép đúng câu vừa nói.",
  ),
  "doc-cornell": how(
    "Kẻ khung trước khi đọc: cột trái rộng bằng ba ngón tay, dải dưới cao bằng bốn dòng kẻ.",
    "Cột phải: “Lá cây thoát hơi nước vào ban ngày.” Cột trái: “Nước trong cây đi đâu?”",
    "Chưa nghĩ ra câu hỏi thì đặt “vì sao”, “khi nào”, “để làm gì” trước ý ở cột phải.",
  ),
  "doc-tom-tat": how(
    "Đọc một mạch. Chỗ nào chưa hiểu thì chấm một dấu ở lề rồi đi tiếp, đừng dừng.",
    "“Nam muốn xin lỗi bà nhưng bà đã về quê.” Một câu nói được cả chuyện lẫn khó khăn.",
    "Dài quá năm câu thì bỏ người phụ, lời thoại và chi tiết tả cảnh trước. Vẫn dài thì gộp hai việc liền nhau.",
  ),
  "doc-so-do": how(
    "Vừa đọc vừa chép những danh từ lặp lại nhiều lần. Đó thường là khái niệm của bài.",
    "“Quang hợp → tạo ra → oxy.” Đọc liền mũi tên thành một câu có nghĩa là nối đúng.",
    "Không biết đặt gì ở giữa thì chọn từ có trong tên bài. Khái niệm chưa nối được thì hỏi: nó gồm gì, nó gây ra gì?",
  ),
  "doc-dat-ten-doan": how(
    "Gấp tờ giấy làm thước, kéo xuống từng đoạn. Đọc xong thì hỏi: đoạn này kể chuyện gì?",
    "“Cơn mưa làm lỡ chuyến đò.” Tên hay nói được việc, không chỉ gọi là “Đoạn mở đầu”.",
    "Viết một câu dài trước, rồi bỏ dần chữ cho tới khi còn sáu.",
  ),
  "doc-doan-tiep": how(
    "Kẹp một mẩu giấy ở giữa truyện trước khi đọc, để khỏi đọc lố.",
    "“Cậu bé sẽ quay lại, vì tác giả tả rất kỹ chiếc nón bỏ quên.” Điều đoán đi kèm chi tiết.",
    "Tìm thứ được nhắc tới hai lần, hoặc lời hứa chưa ai làm. Truyện thường quay lại đó.",
  ),
  "doc-moi-trang-mot-cau": how(
    "Đọc hết trang mới cầm bút, và gấp sách rồi mới viết.",
    "“Người cha bán chiếc xe mà không nói với ai.” Một câu, có người và có việc.",
    "Không biết chọn gì thì viết điều mà nếu xé trang đó đi, truyện sẽ khó hiểu.",
  ),
  "doc-bai-sap-hoc": how(
    "Lật hết bài một lượt, mắt chỉ dừng ở đề mục, hình và chữ in đậm. Chưa đọc câu nào.",
    "Đề mục “Cấu tạo của lá” thành câu hỏi: “Lá gồm những phần nào, phần nào làm việc gì?”",
    "Cứ biến mỗi đề mục thành một câu hỏi là đủ bốn câu.",
  ),
  "doc-hoi-tac-gia": how(
    "Lượt hai đọc chậm. Chỗ nào thấy lạ hoặc thấy thừa thì chấm một dấu ở lề.",
    "“Vì sao tác giả để trời mưa đúng lúc chia tay?” Câu hỏi nhắm vào một lựa chọn của người viết.",
    "Thử nghĩ: bỏ chi tiết này đi thì bài mất gì? Đó thường là lý do nó có ở đây.",
  ),
  "doc-tu-la": how(
    "Đọc hết bài rồi mới khoanh, vì nhiều từ tự rõ nghĩa ở câu sau.",
    "“Con đường khúc khuỷu, hết rẽ trái lại rẽ phải.” Vế sau cho biết khúc khuỷu là quanh co.",
    "Thay thử một từ em biết vào chỗ đó. Câu vẫn xuôi thì em đoán gần đúng rồi.",
  ),
  "doc-su-that-y-kien": how(
    "Đọc từng câu rồi tự hỏi: có đo, đếm hay tra được điều này không? Được thì là sự thật.",
    "“Con sông dài 100 km” thì tra được. “Con sông đẹp nhất vùng” là ý kiến.",
    "Để ý các từ nên, nhất, quá, tuyệt, có lẽ. Câu có những từ ấy thường là ý kiến.",
  ),
  "doc-tho-cham": how(
    "Đọc thành tiếng, chậm. Chỗ nào tự nhiên muốn ngừng thì gạch chéo một nét.",
    "“Nắng chảy”: thấy màu vàng đặc, nghe rất yên, cảm thấy nóng và chậm.",
    "Chưa thấy gì thì nhắm mắt, đọc thầm lại một dòng, rồi hỏi: mình đang đứng ở đâu trong cảnh ấy?",
  ),
  "doc-bang-so-lieu": how(
    "Đặt ngón tay lên tên từng cột và đọc to đơn vị. Chưa có bảng thì lấy một bảng trong sách Địa lí hoặc Toán.",
    "“Cao nhất là cột A, 28 nghìn người, gấp đôi cột thấp nhất.” Có số, có đơn vị, có so sánh.",
    "Bốn câu có thể là: cao nhất, thấp nhất, chênh nhau bao nhiêu, đang tăng hay giảm.",
  ),
  "doc-hai-nhan-vat": how(
    "Chọn hai người từng nói chuyện hoặc chống nhau trong truyện, sẽ dễ so hơn.",
    "Ô việc làm: “Nhường áo mưa cho em.” Chép việc có trong truyện, chưa khen chê.",
    "Ô nào trống thì tìm cảnh hai người gặp cùng một chuyện, xem mỗi người làm gì.",
  ),
  "doc-huong-dan": how(
    "Đọc hết một lượt, tay chưa cầm bút. Lượt sau mới gạch chân các động từ.",
    "“Vặn nắp theo chiều kim đồng hồ tới khi nghe tiếng tách.” Mở đầu là việc phải làm, kết thúc là dấu hiệu đã xong.",
    "Bước nào dài thì đếm xem có mấy động từ. Mỗi động từ thành một bước.",
  ),
  "doc-ke-lai": how(
    "Kẻ hai cột “biết” và “chưa biết”. Điền xong mới bắt đầu kể.",
    "“Tôi nghe tiếng cửa, nhưng không dám quay lại.” Chỉ có điều nhân vật nghe, thấy và nghĩ.",
    "Mở đầu bằng một giác quan: “Tôi nghe…”, “Tay tôi…”. Câu sau sẽ tới.",
  ),
  "doc-khung-xuong": how(
    "Đọc câu đầu và câu cuối của mỗi đoạn trước. Ý kiến chính hay nằm ở đó.",
    "Ý kiến: nên trồng thêm cây ở sân. Lý lẽ: cây cho bóng mát. Bằng chứng: chỗ có cây ai cũng đứng.",
    "Câu trả lời cho “vì sao” là lý lẽ. Câu trả lời cho “sao biết” là bằng chứng.",
  ),
  "doc-40-chu": how(
    "Viết bản 100 chữ thật nhanh, chưa cần hay. Đếm số chữ một dòng rồi nhân lên cho nhanh.",
    "“Trời hôm đó mưa rất to và kéo dài” chỉ cần còn “Trời mưa to”.",
    "Gạch theo thứ tự này: từ tả, ví dụ, chi tiết phụ, từ nối.",
  ),
  // ---------- Looking and listening ----------
  "quan-sat-15": how(
    "Chọn một vật nhỏ ở gần, như chiếc bút hay chậu cây. Mấy phút đầu chỉ nhìn, chưa viết.",
    "“Nắp bút có ba vết răng cắn, vết giữa sâu nhất.” Rõ hơn hẳn “nắp bút bị hỏng”.",
    "Hết ý thì đổi giác quan: sờ, ngửi, gõ nhẹ để nghe. Hoặc đổi chỗ nhìn: lật ngược, ghé sát, lùi xa.",
  ),
  "quan-sat-hinh": how(
    "Đọc tên và chú thích của hai hình trước. Rồi so từng góc một: trên trái, giữa, dưới phải.",
    "“Hình 1 có ba màu trong chú giải, hình 2 chỉ có hai, đều ở góc dưới phải.” Có điểm khác và có vị trí.",
    "So theo danh sách này: màu, số lượng, kích thước, hướng, chú thích, thứ có ở hình này mà thiếu ở hình kia.",
  ),
  "quan-sat-khoa-hoc": how(
    "Kẻ bảng trước: giờ, điều thấy, số đo. Chọn thứ đổi được trong 15 phút, như đá tan, bóng nắng dời, khăn ướt khô dần.",
    "“8 giờ 05: viên đá còn 3 cm, bên ngoài cốc đọng nước.”",
    "Không thấy gì đổi thì ghi “chưa đổi”, đó cũng là số liệu. Giải thích theo khung: “… xảy ra vì …”.",
  ),
  "quan-sat-am-thanh": how(
    "Ngồi yên, nhắm mắt một lúc cho quen tai rồi mới ghi.",
    "“Quạt, sau lưng, đều.” “Tiếng xe, bên phải, xa, một lần.”",
    "Nghe theo từng lớp: trong phòng, trong nhà, ngoài đường, rồi xa hơn nữa.",
  ),
  "quan-sat-ban-tay": how(
    "Đặt bút ở một điểm ứng với cổ tay. Mắt đi tới đâu trên viền bàn tay thì bút đi tới đó, thật chậm.",
    "Hình lần một méo mó là đúng: mắt em đang nhìn tay chứ không nhìn giấy.",
    "Lỡ nhìn xuống giấy thì dừng bút, nhìn lại bàn tay, rồi vẽ tiếp từ chỗ đó.",
  ),
  "quan-sat-bau-troi": how(
    "Chọn một khung đứng yên, như mép cửa sổ, để biết mây trôi về đâu. Không nhìn thẳng vào Mặt Trời.",
    "“Đám mây dài dời từ mép trái tới giữa khung, đuôi tách làm hai.”",
    "Trời không mây thì so màu ở chân trời với màu trên đỉnh đầu, và nhìn ngọn cây để đoán gió.",
  ),
  "quan-sat-nguoi-lam-viec": how(
    "Xin phép người đó trước. Chọn việc có động tác lặp lại, như nhặt rau hay vá xe, để kịp ghi.",
    "“Tay trái giữ, tay phải xoay nửa vòng rồi rút.” Ghi động tác, không ghi “làm rất giỏi”.",
    "Không kịp ghi thì viết tắt, hoặc chỉ theo dõi một bàn tay trong hai phút.",
  ),
  "quan-sat-doan-roi-do": how(
    "Đo gang tay ba lần, lấy số gặp nhiều nhất. Đoán hết tám vật rồi mới bắt đầu đo.",
    "“Bàn: đoán 100 cm, đo được 118 cm, lệch 18 cm.”",
    "Không biết đoán thế nào thì tưởng tượng gang tay mình đặt nối nhau dọc theo vật.",
  ),
  "quan-sat-do-vat-cu": how(
    "Cầm vật lên, xoay đủ các mặt dưới chỗ sáng. Ghi dấu vết trước, để phần đoán lại sau.",
    "“Quai ấm mòn một bên, chắc người dùng hay cầm cùng một tay.”",
    "Với mỗi vết, hỏi: phải làm việc gì nhiều lần thì nó mới thành thế này?",
  ),
  "quan-sat-ba-chiec-la": how(
    "Đặt lá lên giấy, viền theo mép cho đúng kích thước, rồi mới vẽ gân bên trong.",
    "“Mép có răng cưa nhỏ, gân tỏa ra từ cuống như các ngón tay.”",
    "Ba lá giống nhau quá thì so mặt dưới, chỗ cuống nối vào lá, và cách các gân nhỏ chạy.",
  ),
  "quan-sat-buc-tranh": how(
    "Để tranh cách mắt một sải tay. Cho mắt đi từ góc này sang góc kia, chưa viết gì.",
    "“Có một cửa sổ mở, không thấy người.” Ghi điều có trong tranh trước khi ghi cảm nghĩ.",
    "Hết điều để ghi thì đếm: mấy màu, mấy người, ánh sáng từ đâu tới, thứ gì bị cắt ở mép tranh.",
  ),
  "quan-sat-nuoc-tham": how(
    "Kẻ vạch bằng bút chì, giữ dải khăn thẳng đứng, chỉ nhúng vạch đầu tiên vào nước.",
    "“Phút 2: 3 cm. Phút 4: 4,5 cm.” Lần nào cũng ghi cả giờ lẫn số đo.",
    "Lỡ quên một lần đo thì ghi “không đo” rồi đo lần sau. Đừng đoán số.",
  ),
  "quan-sat-ba-huong": how(
    "Chọn vật có cạnh rõ, như hộp bút. Nhắm một mắt khi nhìn, hình sẽ phẳng ra và dễ vẽ hơn.",
    "Chiếc cốc: nhìn từ trước gần giống hình chữ nhật, nhìn từ trên xuống là hai hình tròn lồng nhau.",
    "Vẽ mờ một chiếc hộp vừa khít vật trước: dài, rộng, cao. Rồi vẽ vật nằm gọn trong đó.",
  ),
  "quan-sat-dem-ben-cua-so": how(
    "Kẻ sẵn bốn dòng cho bốn thứ rồi mới đếm. Cứ đủ năm vạch thì gạch chéo một cái cho dễ cộng.",
    "“Xe máy 43, xe đạp 6: cứ một xe đạp thì có khoảng bảy xe máy.”",
    "Đông quá không đếm kịp thì chỉ đếm một chiều đường, và ghi rõ là em làm vậy.",
  ),
  "quan-sat-ban-do-phong": how(
    "Không có thước dài thì đo bằng bước chân, nhưng đo trước xem một bước của em dài bao nhiêu xăng-ti-mét.",
    "“Phòng dài 4 m, một ô ứng với 20 cm, vậy em vẽ 20 ô.”",
    "Vẽ bốn bức tường và cửa trước, đồ lớn sau, đồ nhỏ cuối cùng.",
  ),
  "quan-sat-con-lac": how(
    "Kéo vật lệch một chút rồi thả, đừng đẩy. Đếm một lần khi nó đi rồi trở về chỗ thả.",
    "“10 lần lắc hết 12 giây, vậy một lần là 1,2 giây.”",
    "Ba lượt lệch nhau nhiều thì đo lại lượt lệch nhất, và lần nào cũng thả từ cùng một góc nhỏ.",
  ),
  // ---------- Remembering ----------
  "nho-tu-vung": how(
    "Đọc to mỗi từ ba lần trước khi che. Từ nào giống từ em đã biết thì nối hai từ với nhau.",
    "“borrow: mượn của ai. lend: cho ai mượn. I borrow a pen from Lan.”",
    "Từ nào cứ nhầm thì vẽ một hình nhỏ bên cạnh, hoặc đặt câu về một người em quen.",
  ),
  "nho-the-giay": how(
    "Cắt giấy xong, viết mặt câu hỏi cho cả 8 thẻ rồi mới viết mặt trả lời.",
    "Mặt trước: “Nước sôi ở bao nhiêu độ?” Mặt sau: “100 °C, ở áp suất thường.”",
    "Câu trả lời dài hơn một dòng thì tách thành hai thẻ.",
  ),
  "nho-goi-lai": how(
    "Đọc như thể lát nữa phải kể lại cho người khác. Hết mỗi đoạn, nhắm mắt nhắc lại một câu.",
    "“Có ba loại, loại hai dùng khi …” Viết cả chỗ chưa chắc, để trống phần đã quên.",
    "Không nhớ gì thì viết từ đầu tiên bật ra, rồi hỏi: trước nó là gì, sau nó là gì?",
  ),
  "nho-duong-den-truong": how(
    "Nhắm mắt, bước ra khỏi cửa nhà trong đầu. Em rẽ bên nào trước?",
    "“Qua tiệm sửa xe thì rẽ phải, đi tới cây bàng.” Mốc là thứ ai đi qua cũng thấy.",
    "Quên một đoạn thì nhảy tới chỗ nhớ rõ, rồi đi ngược trở lại.",
  ),
  "nho-thuoc-tho": how(
    "Đọc to, gõ nhẹ tay theo nhịp. Để ý chữ cuối các dòng, vần sẽ gọi dòng sau tới.",
    "“Hôm nay … … đến trường.” Lần đầu bỏ trống chữ dễ, lần sau mới bỏ chữ khó.",
    "Kẹt ở dòng nào thì học riêng chỗ nối: chữ cuối dòng trước với chữ đầu dòng sau.",
  ),
  "nho-quen-roi-nho": how(
    "Đánh số 6 ý. Mỗi ý rút lại còn ba, bốn chữ để bám vào.",
    "“4. Rễ hút nước.” Lần sau nhìn số 4 là nhớ ra cả câu.",
    "Quên ý nào thì để trống đúng số đó, đừng mở sách. Nó hay quay lại ở lần viết sau.",
  ),
  "nho-hom-nay": how(
    "Thử bắt đầu từ lúc này rồi đi lùi về sáng, nhiều người thấy dễ hơn.",
    "“14 tới 16 giờ: học Toán, Huy mượn thước, trời bắt đầu mưa.”",
    "Trống một quãng thì hỏi: lúc đó em ngồi hay đứng, ở cạnh ai, vừa ăn gì?",
  ),
  "nho-ve-lai-hinh": how(
    "Nhìn từ khung ngoài vào trong. Đếm số phần và đọc to tên từng phần.",
    "“Hình có 5 phần, phần 2 nằm trong phần 1.” Nhớ phần nào ở đâu trước, nhớ nét vẽ sau.",
    "Vẽ phần chắc chắn nhất, rồi hỏi: cái gì chạm vào nó?",
  ),
  "nho-dong-tu": how(
    "Đọc to các dạng của một từ liền một hơi, nghe xem từ nào đổi giống từ nào.",
    "“sing, sang, sung” xếp cùng nhóm với “drink, drank, drunk”.",
    "Từ nào không vào nhóm nào thì để riêng, và viết cho nó một câu thật ngắn.",
  ),
  "nho-trang-cong-thuc": how(
    "Viết tên các bài trong chương trước. Tên bài sẽ kéo theo công thức của nó.",
    "“S = a × h. Dùng cho hình bình hành, a và h phải cùng đơn vị.”",
    "Quên công thức thì vẽ hình hoặc thử với số nhỏ, nhiều khi em tự suy lại được.",
  ),
  "nho-truc-thoi-gian": how(
    "Vừa đọc vừa khoanh các mốc thời gian. Chọn 8 sự kiện mà thiếu nó thì chuyện không nối được.",
    "Đặt đúng trước, sau đã rồi mới lo năm. Quên năm thì ghi “khoảng”.",
    "Đặt sự kiện chắc nhất vào giữa trục, rồi hỏi: chuyện gì xảy ra ngay trước nó?",
  ),
  "nho-day-lai": how(
    "Dàn ý chỉ cần ba gạch đầu dòng: nó là gì, vì sao, một ví dụ.",
    "“Cứ tưởng tượng chiếc lá là căn bếp, ánh nắng là bếp lửa.” So với thứ người nghe đã quen.",
    "Ngập ngừng ở đâu thì chấm một dấu ở dàn ý rồi giảng tiếp, đừng dừng lại mở sách.",
  ),
  "nho-ban-do-trong": how(
    "Tìm một hình quen trong đường viền: chữ S, chiếc giày, cái lưng. Nhớ hình đó trước.",
    "“Thành phố nằm phía nam con sông, sát biển.” Nhớ theo thứ nằm bên cạnh.",
    "Đặt hướng bắc và con sông lớn nhất trước, các nơi khác bám vào hai thứ ấy.",
  ),
  "nho-chu-thanh-hinh": how(
    "Đọc khái niệm, nhắm mắt xem hình gì hiện ra đầu tiên rồi vẽ ngay.",
    "“Cung và cầu” có thể thành một chiếc bập bênh.",
    "Khái niệm khó hình dung thì vẽ một người đang làm việc đó, hoặc vẽ điều ngược lại rồi gạch chéo.",
  ),
  "nho-ngoi-nha": how(
    "Đi từ cửa vào theo một chiều, không quay lại. Viết số lên từng chỗ trước khi đặt bài học vào.",
    "“Số 3, tủ lạnh: mở ra thấy một con voi đang run.” Hình càng lạ càng dễ nhớ.",
    "Quên một chỗ thì đứng ở chỗ liền trước, trong đầu, và nhìn quanh.",
  ),
  "nho-nguoc": how(
    "Vừa đọc vừa đánh số các ý ở lề bằng bút chì. Nhớ thật kỹ ý cuối cùng.",
    "“Cuối cùng … Có được vậy là vì … Trước đó nữa …”",
    "Kẹt thì hỏi: chuyện này xảy ra được là nhờ chuyện gì ngay trước nó?",
  ),
  // ---------- Thinking ----------
  "tu-duy-3-bai": how(
    "Chọn một bài dễ để khởi động và hai bài ngang sức. Gạch chân số liệu và câu hỏi trong đề.",
    "“Cho: chu vi 24 cm, dài gấp đôi rộng. Tìm: diện tích.” Viết xong dòng này rồi mới tính.",
    "Đi ngược từ câu hỏi: muốn có nó thì cần biết gì trước? Loay hoay lâu quá thì đánh dấu rồi sang bài khác.",
  ),
  "tu-duy-tim-loi": how(
    "Che lời giải cũ lại. Làm từ đầu như bài mới, viết đủ từng dòng.",
    "“Sai từ dòng 3: chuyển vế mà quên đổi dấu.” Chỉ rõ dòng nào và sai gì.",
    "Không thấy sai ở đâu thì thay kết quả cũ vào đề, xem bên nào lệch.",
  ),
  "tu-duy-ra-de": how(
    "Đọc lại một ví dụ trong sách, rồi đổi số hoặc đổi tình huống của nó.",
    "Câu hiểu bài: “Vì sao phải quy đồng trước khi cộng?” Câu vận dụng: “Hai vòi nước cùng chảy …”",
    "Viết đáp án trước, rồi đặt câu hỏi cho khớp với nó. Giải thử mà số lẻ quá thì sửa đề.",
  ),
  "tu-duy-goc-hoc-tap": how(
    "Vẽ khung mặt bàn trước, rồi đặt từng vật vào đúng chỗ của nó. Vẽ cả dây sạc.",
    "“Điện thoại ngay cạnh vở, cách tay 20 cm: khoanh.”",
    "Không biết bỏ gì thì hỏi: 20 phút tới có dùng nó không? Không thì nó ra khỏi mặt bàn.",
  ),
  "tu-duy-hop-viec": how(
    "Nhớ lại những việc em mê hồi lớp 3, lớp 4, lúc chưa hay cầm máy.",
    "“Gấp máy bay giấy rồi thi bay xa.” Bắt đầu bằng động từ, làm được ngay.",
    "Cạn ý thì đi theo chỗ: trong bếp, ngoài sân, trên giường, một mình, cùng em nhỏ.",
  ),
  "tu-duy-don-dau-oc": how(
    "Đặt bút xuống và viết liền, đừng nhấc lên. Sai chính tả cũng kệ.",
    "“Chưa nộp tiền quỹ, mai kiểm tra Sử, áo chưa khô …” Rời rạc như vậy là đúng.",
    "Không biết viết gì thì viết “không biết viết gì” cho tới khi ý khác tới.",
  ),
  "tu-duy-mot-tuan": how(
    "Tô những ô đã kín trước. Phần trắng còn lại mới là giờ thật của em.",
    "“Thứ Ba 19 giờ: Toán, hai bài, 25 phút.” Có ngày, có giờ, có việc, có số phút.",
    "Không đủ chỗ thì bỏ bớt hoặc chia nhỏ, đừng xếp chồng. Bài khó đặt vào lúc em tỉnh táo nhất.",
  ),
  "tu-duy-de-nham": how(
    "Viết mỗi khái niệm bằng một câu trước khi vẽ vòng tròn.",
    "Khối lượng và trọng lượng: riêng ở đơn vị, một bên là kg, một bên là N.",
    "Thiếu điểm riêng thì so lần lượt: đơn vị, ví dụ, dùng khi nào, đo bằng gì, ký hiệu.",
  ),
  "tu-duy-nam-lan-vi-sao": how(
    "Chọn một việc nhỏ có thật, như “sáng nay đi học muộn”.",
    "“Vì dậy trễ.” Vì sao dậy trễ? “Vì ngủ lúc 12 giờ.” Câu hỏi sau bám vào câu trả lời trước.",
    "Đi tới chỗ đổ lỗi cho người khác thì lùi một bước, hỏi lại phần em làm được.",
  ),
  "tu-duy-ra-lenh": how(
    "Chọn việc ngắn như pha nước chanh. Viết cho một người chưa từng thấy quả chanh.",
    "“Khuấy tới khi không còn đường ở đáy cốc.” Chỗ phải lặp lại có điểm dừng rõ ràng.",
    "Làm thử đúng từng chữ. Chỗ nào em phải tự đoán là chỗ lệnh còn thiếu.",
  ),
  "tu-duy-nguyen-nhan": how(
    "Viết sự kiện vào giữa trang thành một câu ngắn, có ai và có việc gì.",
    "Rễ: “mưa liền ba ngày”. Cành: “đường ngập, trường cho nghỉ”.",
    "Nguyên nhân trả lời “vì sao có nó”. Kết quả trả lời “rồi sao nữa”.",
  ),
  "tu-duy-tin-don": how(
    "Chép nguyên văn câu em nghe được, kể cả chữ “nghe nói”.",
    "“Huy nghe anh họ kể, anh họ đọc trên mạng.” Đi ngược tới người nói đầu tiên.",
    "Cách kiểm tra có thể là: hỏi người có mặt lúc đó, tìm nguồn chính thức, xem tin ra ngày nào.",
  ),
  "tu-duy-chi-tieu": how(
    "Viết số tiền ở đầu trang, có thật hay tưởng tượng đều được. Kẻ hai cột: cần và muốn.",
    "“Vở, 4 quyển: cần, 40 nghìn. Móc khóa: muốn, 25 nghìn.”",
    "Vượt quá số tiền thì hỏi từng món: tháng sau mới mua có sao không? Không sao thì gạch.",
  ),
  "tu-duy-uoc-luong": how(
    "Đổi câu hỏi lớn thành một chuỗi nhân: bao nhiêu lớp, mỗi lớp mấy người, mỗi người mấy tờ?",
    "“Một bạn dùng khoảng 5 tờ một ngày, vì có 5 tiết.” Con số nào cũng kèm lý do.",
    "Không biết một con số thì đoán mức thấp nhất và cao nhất có thể, rồi tính cả hai.",
  ),
  "tu-duy-cau-do": how(
    "Vẽ bốn chiếc ghế, đặt người và đồ vật vào. Nhìn hình đó mà viết manh mối.",
    "“Người cầm ô không ngồi ở đầu hàng.” Loại trừ được, mà chưa nói thẳng.",
    "Ra hai đáp án thì thêm một manh mối về chỗ ngồi cạnh nhau. Không ra đáp án nào thì có hai manh mối chọi nhau.",
  ),
  "tu-duy-hai-ben": how(
    "Viết điều đang tranh luận thành một câu rõ ràng, như “Nên bỏ bài tập về nhà cuối tuần”.",
    "Ủng hộ: “được ngủ đủ”. Ví dụ: “chủ nhật trước em làm bài tới 23 giờ”.",
    "Bí lý lẽ của bên kia thì nghĩ xem ai sẽ không đồng ý, và người đó sẽ nói gì.",
  ),
  "ke-hoach-thiet-bi": how(
    "Nhớ lại hôm qua theo giờ: sáng, trưa, chiều, tối. Mỗi lúc ghi em cầm máy để làm gì.",
    "“19 giờ 30 tới 21 giờ: máy sạc ở phòng khách.” Quy tắc dễ giữ thì có giờ và có chỗ để máy.",
    "Chưa nghĩ ra việc thay thế thì chọn việc xong trong 10 phút: gấp quần áo, chạy một vòng, tưới cây.",
  ),
  "y-nghi-de-sau": how(
    "Đặt tờ “Để sau” ngay cạnh vở, trong tầm tay. Điện thoại thì để ngoài tầm tay.",
    "“Xem Lan trả lời chưa.” Ghi bốn, năm chữ là đủ, rồi cúi xuống làm tiếp.",
    "Cứ nghĩ mãi một chuyện thì ghi thêm giờ sẽ làm nó, như “20 giờ 30”. Có giờ rồi thì tạm gác được.",
  ),
  "tinh-huong-ba-cach": how(
    "Kể như người quay phim: chỉ những gì nhìn thấy, chưa nói ai đúng ai sai.",
    "“Cách 1: nói riêng với bạn. Được: không ai mất mặt. Mất: phải đợi tới giờ ra chơi.”",
    "Mới nghĩ ra một cách thì thêm: chưa làm gì cả, nhờ người khác, hoặc làm ngược lại.",
  ),
  // ---------- Maths ----------
  "toan-loi-van": how(
    "Đọc đề hai lần. Lần hai vừa đọc vừa vẽ, cứ mỗi câu thêm một nét.",
    "“Lan có gấp 3 lần Huy”: vẽ Huy một đoạn, Lan ba đoạn dài bằng nhau.",
    "Thay số trong đề bằng số thật nhỏ, tính thử một lần, rồi làm y như vậy với số của đề.",
  ),
  "toan-can-bep": how(
    "Kẻ bảng bốn cột: nguyên liệu, 4 người, 6 người, 10 người.",
    "“Gạo 600 g cho 4 người, một người 150 g, vậy 6 người là 900 g.” Tìm phần của một người trước.",
    "Trứng ra số lẻ thì làm tròn lên. Gia vị thì nêm dần, không cần nhân thật đúng.",
  ),
  "toan-hai-cach": how(
    "Đọc lời giải cũ, nói ra bằng một câu nó dùng cách gì, rồi cất đi.",
    "Cách cũ đặt ẩn thì cách mới vẽ đoạn thẳng, cùng một đề.",
    "Thử lần lượt: vẽ hình, lập bảng, chọn thử vài số, đi ngược từ kết quả.",
  ),
  "toan-dinh-li": how(
    "Tách định lí làm hai phần: “nếu …” và “thì …”.",
    "“Nếu tam giác có một góc vuông thì …” Vẽ một tam giác không có góc vuông là hình thiếu điều kiện.",
    "Đo thử trên hình thiếu điều kiện: kết luận còn đúng không, lệch ở đâu?",
  ),
  // ---------- Vietnamese ----------
  "van-thu-tay": how(
    "Nghĩ tới lần cuối em gặp người đó. Mở đầu thư bằng chính lần ấy.",
    "“Hôm trước trời mưa, cháu lại nhớ nồi khoai bà luộc.” Một chuyện nhỏ hơn mười lời chúc.",
    "Không biết kể gì thì kể một chuyện vui, một chuyện chưa ổn và một điều muốn hỏi.",
  ),
  "van-dan-y": how(
    "Gạch chân từ quan trọng nhất trong đề. Viết mọi ý ra, kể cả ý chưa hay.",
    "Ý: “Biết ơn thể hiện bằng việc nhỏ.” Dẫn chứng: “dậy sớm nấu cháo khi mẹ ốm”.",
    "Thiếu dẫn chứng thì tìm ở ba nơi: bài đã học, chuyện trong nhà, chuyện em đã đọc ở nguồn tin cậy.",
  ),
  "van-ba-lan-sua": how(
    "Viết liền tám câu, chưa sửa gì. Sửa là việc của ba lần sau.",
    "“Em cảm thấy rất là vui” thành “Em cười một mình suốt đường về”.",
    "Không biết từ nào thừa thì lấy ngón tay che nó đi. Câu không đổi nghĩa thì nó thừa.",
  ),
  "van-hoi-thoai": how(
    "Cho hai người cùng muốn một thứ, như chiếc ghế cạnh cửa sổ.",
    "“Ừ thì cậu ngồi đi.” Nam kéo ghế thật mạnh. Cử chỉ nói hộ cơn giận.",
    "Cho một người nói dài, một người chỉ nói hai, ba chữ. Giọng sẽ tự khác nhau.",
  ),
  // ---------- English ----------
  "anh-ta-can-phong": how(
    "Nhìn từ trái sang phải mà viết tên đồ vật. Từ chưa biết thì vẽ một hình nhỏ thay vào.",
    "“The lamp is next to the window.” Có đồ vật, có vị trí, có mốc.",
    "Câu nào cũng mở đầu được bằng “There is a …”, rồi thêm vị trí vào cuối câu.",
  ),
  "anh-doi-cau": how(
    "Chọn câu ngắn có một động từ. Khoanh chủ ngữ và động từ trước khi đổi.",
    "“She plays.” thành “She doesn’t play.”, “Does she play?”, “She played.”, “She will play.”",
    "Trong câu đã có do, does, did hay will thì động từ chính trở về dạng gốc.",
  ),
  "anh-nhat-ky": how(
    "Viết câu đầu về lúc thức dậy, rồi cứ đi theo giờ trong ngày.",
    "“I ate (bánh cuốn) with my sister.” Chưa biết từ nào thì để tiếng Việt, viết tiếp.",
    "Dùng ba khung này: “I went …”, “I saw …”, “I felt …”. Xong ba câu là có đà.",
  ),
  "anh-dien-cho-trong": how(
    "Bỏ trống động từ, giới từ và từ nối. Đừng bỏ trống tên riêng.",
    "“She ___ (go) to school ___ bus.” Đọc cả câu rồi mới điền.",
    "Hỏi trước: chỗ này cần động từ, giới từ hay danh từ? Thu hẹp rồi mới đoán.",
  ),
  // ---------- Science ----------
  "khtn-giot-nuoc": how(
    "Vẽ sáu nơi thành một vòng tròn trước, mũi tên vẽ sau.",
    "“Tôi nằm trên lá. Nắng lên, tôi nhẹ dần rồi bay.” Cạnh mũi tên ấy ghi: bay hơi.",
    "Ở mỗi mũi tên hỏi: nước đang ở thể nào, chuyển sang thể nào? Rồi mới chọn từ.",
  ),
  "khtn-luoi-thuc-an": how(
    "Viết cây cỏ trước, rồi tới con ăn cây, rồi tới con ăn những con đó.",
    "“Lá rau → sâu → chim sâu.” Mũi tên chỉ về phía kẻ ăn.",
    "Không biết một con ăn gì thì nghĩ xem em hay thấy nó ở đâu, hoặc tra trong sách.",
  ),
  "khtn-thiet-ke-thi-nghiem": how(
    "Viết câu hỏi theo khung: “… có làm … nhanh hơn không?”",
    "“Đổi: loại giấy. Đo: số giây nước thấm hết 5 cm. Giữ nguyên: lượng nước, cỡ giấy, chỗ đặt.”",
    "Câu hỏi không đo được bằng số thì đổi thành “bao lâu”, “bao nhiêu” hoặc “mấy lần”.",
  ),
  "khtn-dien-trong-nha": how(
    "Đi một vòng đọc nhãn, chỗ cao thì nhờ người lớn. Không tháo máy, không chạm vào ổ điện.",
    "“Quạt 50 W chạy 4 giờ: 50 × 4 = 200 Wh, tức là 0,2 kWh.”",
    "Không tìm thấy nhãn thì ghi “chưa rõ” và chọn thiết bị khác.",
  ),
  // ---------- History and geography ----------
  "dia-que-em": how(
    "Đặt nhà em hoặc trường vào giữa trang, rồi vẽ con đường lớn nhất đi qua đó.",
    "“Chợ họp từ 5 giờ sáng, tới 7 giờ là hết cá.” Điều có thật mà người khách dùng được.",
    "Không chắc hướng bắc thì nhớ Mặt Trời mọc ở phía đông.",
  ),
  "su-phong-van": how(
    "Đọc bài, gạch chân những việc nhân vật đã làm. Mỗi việc có thể thành một câu hỏi.",
    "“Lúc quyết định dời đô, ông cân nhắc điều gì?” Câu hỏi nhắm vào một lựa chọn.",
    "Đổi kiểu hỏi: khi nào, vì sao, khó nhất là gì, nếu làm lại thì sao?",
  ),
  "su-mot-ngay-xua": how(
    "Chọn người, rồi ghi đủ sáu chi tiết từ sách trước khi viết dòng đầu tiên.",
    "“Gà gáy, tôi nhóm lò, đất sét nhào hôm qua đã dẻo.” Kể theo giờ trong ngày.",
    "Không biết họ ăn gì, mặc gì thì khoanh lại là “tưởng tượng”, hoặc tìm thêm trong bài.",
  ),
  "dia-hai-vung": how(
    "Điền theo từng dòng, xong dòng này mới sang dòng khác. Chỗ khác nhau sẽ hiện ra ngay.",
    "“Đất dốc nên ruộng phải làm bậc thang.” Dòng địa hình giải thích dòng nghề.",
    "Viết theo khung “Vì … nên …”. Vế đầu lấy ở dòng địa hình hoặc khí hậu.",
  ),
  // ---------- The team's scenarios, question by question ----------
  "thu-thach-hanh-tinh-xanh": hints(
    "Một vỏ chai vứt ra đất thì bao lâu mới mất, và nó vỡ thành gì? Hai việc: một việc để bớt dùng, một việc để dùng lại.",
    "Kể những người có mặt ở trường mỗi ngày, mỗi người làm được gì. Rồi hỏi: trường bẩn thì ai chịu?",
    "Tính số chai một ngày, rồi số chai bớt được một ngày, cuối cùng nhân với số ngày.",
    "Bắt đầu bằng một lời rủ, đừng bắt đầu bằng lời trách. Nói to lên xem nếu là em, em có muốn nghe không.",
    "Chọn đúng một việc cụ thể. Viết dài trước, rồi gạch bớt cho còn 12 từ.",
  ),
  "thu-thach-bi-mat-suc-khoe": hints(
    "Nước đi khỏi cơ thể bằng những đường nào? Dấu hiệu: nhớ lại lúc em khát lả sau giờ thể dục.",
    "Tách ba thói quen ra ba dòng. Mỗi dòng viết: sáng hôm sau người thế nào, vào lớp thế nào.",
    "Tính mỗi ngày bớt được mấy giờ, rồi nhân với số ngày.",
    "Nghĩ theo thứ tự: hỏi thăm, lắng nghe, rủ bạn làm một việc, rồi tìm người lớn nào nếu bạn vẫn buồn.",
    "Chọn bốn mốc trong ngày: sáng, sau giờ học, tối, trước khi ngủ. Mỗi mốc ghi giờ và một việc.",
  ),
  "thu-thach-hanh-trinh-an-toan": hints(
    "Từ lúc mắt thấy tới lúc xe đứng lại có hai đoạn: đoạn tay chưa kịp bóp phanh và đoạn xe còn trôi. Điều gì làm mỗi đoạn dài ra?",
    "Thử tưởng tượng một ngã tư đông người mà không có đèn trong năm phút.",
    "Đổi 1 giờ ra phút. 10 km hết chừng ấy phút thì 1 km hết bao nhiêu, 2 km hết bao nhiêu?",
    "Nói riêng với bạn, nói điều em lo, rồi gợi một cách khác để bạn vẫn nghe được máy.",
    "Mỗi việc mở đầu bằng một động từ, và phải làm được ngay sáng mai.",
  ),
  "thu-thach-an-toan-mang": hints(
    "Người khác có mật khẩu của em thì họ vào được những đâu? Kể hai chuyện xấu có thể xảy ra.",
    "Đổi vai: ảnh em bị đăng mà không ai hỏi, em thấy thế nào? Đăng rồi có lấy lại được hết không?",
    "Đổi 2 giờ ra phút, trừ phần học, nhân với số ngày, rồi đổi lại thành giờ và phút.",
    "Ba điều cần quyết: có trả lời không, giữ lại gì làm bằng chứng, kể với ai.",
    "Đi qua từng thứ: mật khẩu, kết bạn, hình ảnh, lời nói, thời gian. Mỗi thứ một nguyên tắc.",
  ),
  "thu-thach-bat-coc-truc-tuyen": hints(
    "Gạch chân từng điều kẻ đó bắt em làm. Điều nào khiến em không hỏi được ai?",
    "Với mỗi thông tin, hỏi: kẻ xấu biết được thì dùng nó để làm gì?",
    "Tìm chỗ dọa và chỗ bắt giữ bí mật. Kiểm chứng: gọi cho ai, bằng số nào mà em đã biết từ trước?",
    "Nghĩ theo thời gian: ngay lúc nghe máy, một phút sau, khi gặp người lớn em tin, và sau đó.",
    "Viết như lời dặn em út: ngắn, nói rõ việc phải làm đầu tiên. Xong thì đếm lại số từ.",
  ),
  "thu-thach-phong-chay": hints(
    "Người cầm xô nước dội vào ổ điện thì điện đi đường nào? Nguyên nhân gây cháy: nhìn quanh bếp và các ổ cắm nhà em.",
    "Lúc khói tới thì còn kịp học cách dùng bình chữa cháy không? Nghĩ về vài phút đầu tiên.",
    "Mỗi bình mấy lít, có mấy bình?",
    "Đi từ lúc thấy khói: báo cho ai, ngắt gì nếu an toàn, đi ra thế nào khi có khói, gọi số nào, có quay lại lấy đồ không?",
    "Chia theo lúc: khi nấu ăn, khi sạc điện, trước khi ra khỏi nhà, lối thoát, số cần nhớ.",
  ),
  "thu-thach-ranh-gioi-an-toan": hints(
    "Nhớ lại bài về quyền trẻ em: lời nói, hình ảnh và đụng chạm đều có thể xâm phạm một người. Dấu hiệu cảnh báo hay đi cùng quà và bí mật.",
    "Cơ thể của ai thì người đó quyết định. Em được nói gì, được rời đi không, được kể với ai?",
    "Gạch chân hai chỗ trong tin nhắn: chỗ đổi chác, và chỗ bắt giấu.",
    "Nghĩ theo thứ tự: nói không, rời đi, kể với người lớn em tin, giữ lại tin nhắn. Tổng đài 111 nghe trẻ em cả ngày lẫn đêm, và đây không phải lỗi của em.",
    "Viết một câu em muốn nhớ ra đúng lúc sợ. Viết dài trước, rồi bỏ bớt cho còn 12 từ.",
  ),
  "thu-thach-phong-duoi-nuoc": hints(
    "Nghĩ về sức người: lạnh, mệt, chuột rút. Rồi nghĩ về nước: sâu, xoáy, chảy mạnh.",
    "Dưới mặt nước đục có gì em không nhìn thấy? Hai địa điểm: những chỗ có nước gần nhà hoặc trên đường đi học.",
    "1,2 km là mấy phần của 4 km? Lấy phần ấy của 60 phút.",
    "Điều đầu tiên là không nhảy xuống. Vậy đứng trên bờ, em gọi được ai, ném được gì, đưa được gì?",
    "Đi qua từng lúc: đi với ai, bơi ở đâu, trước khi xuống nước, khi đang bơi, khi bạn rủ làm liều.",
  ),
  "thu-thach-noi-khong-ma-tuy": hints(
    "Não lo việc nhớ, ngủ, quyết định và điều khiển cảm xúc. Chất gây nghiện làm hỏng những việc nào?",
    "Em không biết trong gói có gì. Nếu đó là đồ cấm thì người đang cầm nó sẽ gặp chuyện gì?",
    "Tách câu nói làm hai nửa: “một lần không sao” và “muốn dừng là dừng”. Mỗi nửa sai ở đâu?",
    "Nghĩ ra: một câu từ chối ngắn, một cách rời đi, một người để kể, và việc nhận đồ giúp.",
    "Viết cho một bạn đang phân vân. Nói điều bạn giữ được khi từ chối. Đếm lại đủ 12 từ.",
  ),
  "thu-thach-khong-bat-nat": hints(
    "Bạo lực không chỉ là đánh. Nghĩ thêm về lời nói, việc cô lập, và chuyện trên mạng.",
    "Kẻ ba cột: người bị hại, người gây ra, cả lớp. Mỗi cột viết hai dòng.",
    "Đặt chuyện này cạnh định nghĩa em vừa viết: bạn có bị tổn thương không, có bị gạt ra ngoài không?",
    "Có việc làm ngay lúc đó, có việc làm sau với bạn, có việc báo người lớn. Việc nào cũng phải an toàn cho chính em.",
    "Nghĩ tới giờ ra chơi, nhóm chat của lớp, chỗ ngồi, lúc có bạn mới. Mỗi nơi một việc nhỏ.",
  ),
  "thu-thach-nao-bong-ngo": hints(
    "Nhớ lại một lần em vừa học vừa xem: sau đó em nhớ được bao nhiêu? Viết riêng hai phần, chú ý và ghi nhớ.",
    "Biểu hiện là điều nhìn thấy được, như “cứ vài phút lại cầm máy”. Còn chuyện “mắc bệnh” thì ai mới được kết luận?",
    "Đổi hết ra phút rồi trừ. Câu b: nhân với số ngày, rồi đổi từ phút sang giờ.",
    "Nghĩ tới chỗ để máy, thông báo, mặt bàn, và tờ giấy ghi lại những ý nghĩ chen ngang.",
    "Viết theo khung: “Trong 20 phút tới em sẽ …, máy để ở …, xong thì em có …”.",
  ),
};
