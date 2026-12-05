/** Tình huống và tiêu chí từ bộ tài liệu “CÂU HỎI CHAT BOT (2)” của dự án.
 * Bản thử nghiệm lưu câu trả lời trên thiết bị; KHÔNG gọi AI để chấm tự động. */
export type ChallengeQuestion = { prompt: string; rubric: string };
export type FocusChallenge = {
  id: string;
  title: string;
  topic: string;
  scenario: string;
  questions: readonly ChallengeQuestion[];
  /** Kĩ năng mỗi câu rèn luyện, ghi như trong tài liệu (“Câu 1. Kiến thức KHTN”…). */
  skills: readonly string[];
  /** Số phút theo “Phân bổ thời gian” của tài liệu: đọc tình huống, câu 1–2, câu 3, câu 4, câu 5. Bỏ trống khi tài liệu không ghi. */
  plan?: readonly [number, number, number, number, number];
  /** Tình huống nâng cao gợi ý làm sau bài và các nguyên tắc để tự đối chiếu, theo tài liệu. */
  followUp?: { prompt: string; principles?: readonly string[] };
  /** Thông điệp ghi nhớ của bộ câu hỏi. */
  motto?: string;
  /** Lưu ý an toàn rút từ tài liệu, hiện ngay khi bắt đầu. */
  safety?: string;
};
export const CHALLENGES: readonly FocusChallenge[] = [
  {
    id: "hanh-tinh-xanh",
    title: "Giải cứu hành tinh xanh",
    topic: "Khoa học · Trách nhiệm cộng đồng",
    skills: ["Kiến thức KHTN", "Kiến thức KHXH", "Tư duy và giải quyết vấn đề", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 4, 4, 4],
    scenario: "Sau giờ ra chơi, sân trường có chai nhựa, túi nilon và vỏ bánh. Một số vòi nước vẫn chảy và thùng rác chưa được phân loại. Em hãy đề xuất kế hoạch giúp trường xanh, sạch và tiết kiệm tài nguyên.",
    questions: [
      { prompt: "Vì sao rác thải nhựa ảnh hưởng lâu dài tới môi trường? Nêu hai việc giảm rác nhựa tại trường.", rubric: "Nêu tác hại của nhựa và hai giải pháp thực tế, phù hợp." },
      { prompt: "Ai có trách nhiệm giữ gìn vệ sinh trường học? Vì sao?", rubric: "Thấy được trách nhiệm chung của học sinh, nhà trường và cộng đồng." },
      { prompt: "30 học sinh dùng một chai nhựa mỗi ngày. Giảm một nửa trong 5 ngày thì bớt được bao nhiêu chai?", rubric: "30 × 5 × 50% = 75 chai nhựa." },
      { prompt: "Em sẽ nhắc một người bạn vứt vỏ bánh xuống sân như thế nào để vẫn thân thiện?", rubric: "Nhắc lịch sự, tôn trọng, không chế giễu hoặc gây mâu thuẫn." },
      { prompt: "Viết khẩu hiệu tối đa 12 từ kêu gọi bảo vệ môi trường học đường.", rubric: "Ngắn gọn, sáng tạo, tích cực và phù hợp chủ đề." }
    ]
  },
  {
    id: "bi-mat-suc-khoe",
    title: "Giải mã bí mật sức khỏe",
    topic: "Sức khỏe · Thói quen học tập",
    skills: ["Kiến thức KHTN", "Kiến thức KHXH", "Tư duy và tính toán", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    scenario: "Một số học sinh thức khuya, bỏ bữa sáng, dùng điện thoại nhiều giờ và ít vận động nên thường mệt và khó tập trung. Em trở thành Đại sứ sức khỏe học đường.",
    questions: [
      { prompt: "Vì sao cơ thể cần đủ nước mỗi ngày? Nêu hai dấu hiệu thường gặp khi thiếu nước.", rubric: "Nêu vai trò của nước và hai dấu hiệu thiếu nước phù hợp." },
      { prompt: "Thức khuya, bỏ bữa sáng và ít vận động ảnh hưởng thế nào tới học tập, sinh hoạt?", rubric: "Nêu ảnh hưởng tới sức khỏe, tinh thần và khả năng học tập." },
      { prompt: "Giảm xem video giải trí từ 3 giờ xuống 1 giờ mỗi ngày thì 7 ngày tiết kiệm bao nhiêu giờ?", rubric: "(3 − 1) × 7 = 14 giờ." },
      { prompt: "Bạn em hay buồn, ít giao tiếp và thức khuya xem điện thoại. Em làm gì để giúp bạn?", rubric: "Lắng nghe, động viên và gợi ý tìm sự hỗ trợ từ người lớn đáng tin cậy khi cần." },
      { prompt: "Viết thời gian biểu ngắn gồm 4 việc giúp khỏe mạnh và tập trung hơn.", rubric: "Bốn việc làm thiết thực, hợp lý và phù hợp lịch sinh hoạt." }
    ]
  },
  {
    id: "hanh-trinh-an-toan",
    title: "Giải mã hành trình an toàn",
    topic: "An toàn giao thông · Kỹ năng sống",
    skills: ["Kiến thức KHTN", "Kiến thức KHXH", "Tư duy và tính toán", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Nêu một hành vi khi tham gia giao thông mà em cần thay đổi, và em sẽ thay đổi thế nào." },
    scenario: "Trên đường đến trường, có học sinh đi xe đạp dàn hàng, một bạn vừa dùng điện thoại vừa điều khiển xe đạp điện; người đi bộ qua đường khi đèn chưa cho phép. Em là tuyên truyền viên an toàn giao thông.",
    questions: [
      { prompt: "Vì sao phương tiện đang chạy không thể dừng ngay khi phát hiện chướng ngại? Nêu yếu tố tăng nguy cơ va chạm.", rubric: "Giải thích quán tính hoặc thời gian phản ứng; nêu ví dụ như tốc độ cao, mất tập trung, đường trơn." },
      { prompt: "Vì sao phải tuân thủ đèn tín hiệu, biển báo và luật giao thông?", rubric: "Hiểu tác dụng bảo đảm an toàn và hậu quả của việc đi tùy tiện." },
      { prompt: "Đi 2 km với tốc độ trung bình 10 km/giờ cần bao nhiêu phút?", rubric: "2 ÷ 10 × 60 = 12 phút." },
      { prompt: "Em khuyên bạn vừa dùng điện thoại vừa đi xe đạp điện thế nào để không làm bạn ngại?", rubric: "Khuyên chân thành, lịch sự và đề nghị không dùng điện thoại khi đang điều khiển xe." },
      { prompt: "Đề xuất ba việc để học sinh đi lại văn minh, an toàn.", rubric: "Ba hành động cụ thể, phù hợp lứa tuổi và quy định." }
    ]
  },
  {
    id: "an-toan-mang",
    title: "Giải mã cạm bẫy không gian mạng",
    topic: "An toàn số · Quyền riêng tư",
    skills: ["Kiến thức về công nghệ số", "Kiến thức KHXH", "Tư duy và tính toán", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Nếu phát hiện một người lạ dùng tài khoản giả để nhắn tin đe dọa hoặc dụ dỗ một bạn trong lớp, em sẽ làm gì?", principles: ["Không làm theo yêu cầu của đối tượng.", "Không tiếp tục cung cấp thông tin cá nhân.", "Lưu tin nhắn, hình ảnh làm bằng chứng; chặn và báo cáo tài khoản khi phù hợp.", "Báo ngay cho cha mẹ, giáo viên hoặc người lớn đáng tin cậy."] },
    scenario: "Một tài khoản lạ báo trúng thưởng và yêu cầu nhập mật khẩu; người mới quen trên mạng hỏi địa chỉ, rủ gặp riêng. Một số bạn chia sẻ hình ảnh người khác khi chưa được đồng ý.",
    questions: [
      { prompt: "Vì sao không nhấn liên kết lạ hoặc tiết lộ mật khẩu, OTP? Nêu hai nguy cơ.", rubric: "Nhận diện nguy cơ bị lừa đảo, lộ thông tin, mất tài khoản hoặc tài sản." },
      { prompt: "Vì sao cần tôn trọng riêng tư của người khác khi đăng ảnh và thông tin?", rubric: "Giải thích được quyền riêng tư và sự tôn trọng người khác." },
      { prompt: "Mỗi ngày dùng Internet 2 giờ, trong đó học 45 phút. Sau 7 ngày, thời gian giải trí là bao lâu?", rubric: "Mỗi ngày 75 phút; cả tuần 525 phút = 8 giờ 45 phút." },
      { prompt: "Người quen qua mạng yêu cầu gửi ảnh riêng tư và giữ bí mật. Em xử lý thế nào?", rubric: "Không gửi, dừng trao đổi và tìm hỗ trợ từ cha mẹ, thầy cô hoặc người lớn đáng tin cậy." },
      { prompt: "Đề xuất năm nguyên tắc sử dụng Internet an toàn, văn minh.", rubric: "Năm nguyên tắc cụ thể, khả thi và có trách nhiệm." }
    ]
  },
  {
    id: "bat-coc-truc-tuyen",
    title: "Giải mã cạm bẫy bắt cóc trực tuyến",
    topic: "An toàn số · Kĩ năng tự bảo vệ",
    skills: ["Nhận diện tình huống", "Kiến thức xã hội và pháp luật", "Tư duy và xử lí thông tin", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Một người lạ gọi điện, yêu cầu em đến một địa điểm theo chỉ dẫn và tuyệt đối không báo cho bố mẹ. Em sẽ làm gì?", principles: ["Bình tĩnh, không làm theo yêu cầu.", "Không tự ý đến địa điểm hẹn gặp.", "Báo ngay cho cha mẹ, giáo viên hoặc người lớn đáng tin cậy.", "Lưu bằng chứng và nhờ người lớn liên hệ cơ quan công an khi cần."] },
    motto: "Không tin người lạ – Không giữ bí mật nguy hiểm – Không tự ý đi gặp – Luôn báo người lớn.",
    safety: "Không phải mọi tin nhắn từ người lạ đều là bắt cóc trực tuyến, nhưng lời đe dọa, đòi giữ bí mật hay hẹn gặp riêng cần được báo ngay cho người lớn đáng tin cậy.",
    scenario: "Người lạ trên mạng xưng là công an, nói em liên quan tới một vụ việc, yêu cầu giữ bí mật với gia đình, đến một nơi ở riêng, tắt điện thoại và gọi video. Cùng lúc, kẻ đó báo gia đình rằng em bị bắt cóc và đòi chuyển tiền. Em là thành viên đội tuyên truyền phòng chống bắt cóc trực tuyến.",
    questions: [
      { prompt: "Tình huống trên có những dấu hiệu đáng ngờ nào? Vì sao đây có thể là thủ đoạn bắt cóc trực tuyến?", rubric: "Nhận diện giả danh, đe dọa, yêu cầu giữ bí mật, cô lập học sinh và lừa gia đình chuyển tiền." },
      { prompt: "Vì sao cần bảo vệ địa chỉ nhà, số điện thoại, lịch học và ảnh riêng tư khi dùng mạng xã hội?", rubric: "Hiểu nguy cơ thông tin cá nhân bị lợi dụng để theo dõi, dụ dỗ hoặc lừa đảo." },
      { prompt: "Tin nhắn: “Em đang liên quan đến một vụ án. Nếu kể với bố mẹ, gia đình em sẽ gặp nguy hiểm. Hãy làm theo hướng dẫn của anh”. Chỉ ra hai điểm bất hợp lí và cách kiểm chứng an toàn.", rubric: "Tự xưng cơ quan chức năng nhưng đòi giữ bí mật, không cho liên hệ gia đình là bất thường; kiểm chứng qua cha mẹ và cơ quan chức năng bằng kênh chính thức." },
      { prompt: "Nhận cuộc gọi, tin nhắn đe dọa, dụ đến nơi vắng người và đòi giữ bí mật, em làm gì? Nêu ít nhất 4 việc.", rubric: "Không làm theo; không tự đi gặp người lạ; báo ngay cha mẹ, thầy cô hoặc người lớn tin cậy; lưu bằng chứng, liên hệ công an khi cần." },
      { prompt: "Viết thông điệp cảnh báo tối đa 15 từ giúp học sinh nhớ cách phòng tránh bắt cóc trực tuyến.", rubric: "Rõ ràng, dễ nhớ, có tính cảnh báo và hướng dẫn hành động." }
    ]
  },
  {
    id: "phong-chay",
    title: "Chủ động phòng cháy – Bình tĩnh thoát hiểm",
    topic: "Phòng cháy, chữa cháy · Kĩ năng thoát nạn",
    skills: ["Kiến thức KHTN", "Kiến thức xã hội", "Tư duy và tính toán", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Em đang ở tầng 2 và thấy khói dày bốc lên từ cầu thang. Em định chạy xuống cầu thang để thoát ra ngoài. Em sẽ xử lí thế nào?", principles: ["Không lao vào khu vực có khói dày hoặc lửa.", "Báo động, gọi 114 và thông báo vị trí của mình.", "Nếu lối thoát bị chặn: đóng cửa ngăn khói, tìm chỗ an toàn, che khe cửa và ra hiệu cho lực lượng cứu hộ.", "Không nhảy từ trên cao xuống, không quay lại lấy đồ đạc.", "Làm theo hướng dẫn của lực lượng chữa cháy, cứu nạn, cứu hộ."] },
    motto: "Phòng cháy hơn chữa cháy – Phát hiện sớm – Báo động nhanh – Thoát nạn an toàn.",
    safety: "Đây là bài tập tình huống, không thay thế buổi thực hành phòng cháy. Khi có cháy, ưu tiên báo động, thoát nạn và gọi 114; không tự chữa cháy điện.",
    scenario: "Buổi tối, gia đình em phát hiện khói bốc lên từ ổ cắm điện. Có người định dùng nước dội vào ổ điện, người khác muốn quay vào phòng lấy tài sản. Em là tuyên truyền viên phòng cháy, chữa cháy, đưa ra cách xử lí an toàn.",
    questions: [
      { prompt: "Vì sao không được dùng nước dập đám cháy từ thiết bị điện khi chưa ngắt điện? Nêu hai nguyên nhân thường gây cháy trong gia đình.", rubric: "Hiểu nguy cơ điện giật khi chưa ngắt nguồn; nêu nguyên nhân như chập điện, quá tải, bất cẩn khi đun nấu." },
      { prompt: "Vì sao gia đình và nhà trường cần kiến thức, phương tiện phòng cháy, chữa cháy và lối thoát nạn an toàn?", rubric: "Nhận thức vai trò của phòng ngừa, chuẩn bị phương tiện và lối thoát nạn." },
      { prompt: "Một bình chữa cháy chứa 4 lít chất chữa cháy. Gia đình có 3 bình. Tổng cộng bao nhiêu lít?", rubric: "Tính đúng: 4 × 3 = 12 lít." },
      { prompt: "Khi phát hiện cháy trong nhà, em làm gì để bảo vệ bản thân? Nêu ít nhất 4 việc.", rubric: "Bình tĩnh báo động, gọi người lớn, thoát theo lối an toàn, cúi thấp khi có khói, gọi 114 khi đã an toàn; không quay lại lấy tài sản." },
      { prompt: "Đề xuất 5 nguyên tắc phòng cháy, chữa cháy học sinh cần nhớ ở nhà và ở trường.", rubric: "Năm nguyên tắc cụ thể, thiết thực và phù hợp." }
    ]
  },
  {
    id: "ranh-gioi-an-toan",
    title: "Ranh giới an toàn – Bảo vệ chính mình",
    topic: "Bảo vệ cơ thể · Kĩ năng tự bảo vệ",
    skills: ["Nhận diện kiến thức", "Hiểu biết và quyền trẻ em", "Tư duy và nhận diện nguy cơ", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Một người quen yêu cầu em giữ bí mật về hành vi khiến em không thoải mái và nói nếu kể với cha mẹ thì em sẽ gặp rắc rối. Em sẽ làm gì?", principles: ["Em có quyền từ chối mọi hành vi tiếp xúc không mong muốn.", "Không làm theo yêu cầu giữ bí mật gây nguy hiểm.", "Tìm đến cha mẹ, thầy cô hoặc người lớn đáng tin cậy để chia sẻ.", "Khi cần hỗ trợ, gọi Tổng đài quốc gia bảo vệ trẻ em 111."] },
    motto: "Cơ thể em là của em – Em có quyền nói KHÔNG – Đừng giữ bí mật khi bị xâm hại – Hãy tìm người giúp đỡ.",
    safety: "Em không cần viết về trải nghiệm riêng của mình. Nếu em đang gặp chuyện tương tự, hãy nói với người lớn tin cậy hoặc gọi 111 (miễn phí, 24/7).",
    scenario: "Một học sinh thường nhận tin nhắn từ người quen, đề nghị gửi hình ảnh riêng tư và hứa tặng quà, dặn không được kể với cha mẹ, thầy cô. Khi gặp mặt, người đó có hành vi khiến em không thoải mái và đòi giữ bí mật. Em là tuyên truyền viên bảo vệ trẻ em.",
    questions: [
      { prompt: "Thế nào là xâm hại tình dục trẻ em? Nêu hai hành vi hoặc dấu hiệu cảnh báo nguy cơ.", rubric: "Hiểu đúng khái niệm; nhận diện hành vi xâm phạm cơ thể hoặc dụ dỗ liên quan tới hình ảnh nhạy cảm." },
      { prompt: "Vì sao cần tôn trọng ranh giới cơ thể của người khác? Khi bị tiếp xúc khiến em không thoải mái, em có quyền làm gì?", rubric: "Hiểu quyền được bảo vệ, quyền từ chối và quyền tìm kiếm sự giúp đỡ." },
      { prompt: "Tin nhắn: “Hãy gửi ảnh riêng tư cho anh, anh sẽ tặng quà và tuyệt đối không được kể với ai”. Chỉ ra hai dấu hiệu nguy hiểm và vì sao không làm theo.", rubric: "Nhận diện dụ dỗ bằng quà, yêu cầu giữ bí mật và đòi hình ảnh riêng tư." },
      { prompt: "Bị đụng chạm không mong muốn hoặc bị ép gửi ảnh riêng tư, em làm gì? Nêu ít nhất 4 cách xử lí an toàn.", rubric: "Nói “Không”, rời khỏi tình huống, tìm người lớn tin cậy, lưu bằng chứng khi an toàn, báo cha mẹ, thầy cô hoặc gọi Tổng đài 111." },
      { prompt: "Viết thông điệp tối đa 12 từ giúp học sinh nhớ cách bảo vệ cơ thể, phòng tránh xâm hại.", rubric: "Rõ ràng, dễ nhớ, có ý nghĩa bảo vệ bản thân." }
    ]
  },
  {
    id: "phong-duoi-nuoc",
    title: "Vượt qua vùng nước nguy hiểm",
    topic: "Phòng chống đuối nước · Hỗ trợ người gặp nạn",
    skills: ["Kiến thức KHTN", "Kiến thức xã hội", "Tư duy và tính toán", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Bạn em bị ngã xuống ao, đang chới với và kêu cứu. Em không biết bơi. Em sẽ làm gì?", principles: ["Hô hoán thật to để gọi người lớn và những người xung quanh.", "Gọi lực lượng cứu hộ, cấp cứu; có thể gọi 112 hoặc 114.", "Tìm vật nổi, dây, sào dài để hỗ trợ từ trên bờ hoặc chỗ an toàn.", "Không nhảy xuống nước, không lao ra vùng nguy hiểm để cứu người."] },
    motto: "Không tắm sông, hồ tự phát – Không bơi khi không có người giám sát – Không tự ý nhảy xuống cứu người đuối nước.",
    safety: "Học sinh THCS ưu tiên cứu gián tiếp từ nơi an toàn: hô hoán, gọi trợ giúp, đưa vật nổi, dây hoặc sào. Không tự xuống nước cứu người khi chưa được huấn luyện.",
    scenario: "Chiều hè, một nhóm học sinh rủ nhau ra sông tắm. Một bạn bơi ra xa, bị đuối sức và chới với. Vài bạn hoảng hốt định nhảy xuống cứu, số khác đứng nhìn. Em là thành viên đội tuyên truyền phòng chống đuối nước.",
    questions: [
      { prompt: "Vì sao người có thể bị chìm hoặc đuối sức dưới nước? Nêu hai yếu tố làm tăng nguy cơ đuối nước.", rubric: "Hiểu nguy cơ; nêu yếu tố như không biết bơi, kiệt sức, nước chảy mạnh, nơi sâu nguy hiểm." },
      { prompt: "Vì sao không tự ý bơi ở sông, hồ, ao, suối khi không có người lớn giám sát? Nêu hai địa điểm cần cảnh giác.", rubric: "Nhận thức nguy cơ khi bơi không có giám sát; nêu địa điểm như sông, hồ, ao, suối, kênh mương, hố công trình." },
      { prompt: "Đi bộ 1,2 km tới bể bơi với tốc độ 4 km/giờ thì mất bao nhiêu phút?", rubric: "(1,2 : 4) × 60 = 18 phút." },
      { prompt: "Thấy người chới với giữa dòng nước, em hỗ trợ thế nào mà không tự đặt mình vào nguy hiểm? Nêu ít nhất 4 việc.", rubric: "Hô hoán gọi người lớn; gọi 112 hoặc 114; đưa sào, dây, phao, vật nổi từ chỗ an toàn; không tự nhảy xuống cứu." },
      { prompt: "Đề xuất 5 nguyên tắc phòng chống đuối nước cho học sinh THCS trong mùa hè.", rubric: "Năm nguyên tắc cụ thể, thiết thực." }
    ]
  },
  {
    id: "noi-khong-ma-tuy",
    title: "Lựa chọn thông minh – Nói không với ma túy",
    topic: "Phòng, chống ma túy · Kĩ năng từ chối",
    skills: ["Kiến thức KHTN", "Kiến thức xã hội", "Tư duy và nhận diện nguy cơ", "Kĩ năng sống", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Một người bạn nhờ em giữ hộ một gói kẹo lạ và nói đó là đồ bình thường. Sau đó em biết có người nghi gói đồ chứa chất ma túy. Em sẽ làm gì?", principles: ["Không nhận, không dùng, không nếm thử hoặc tự ý vận chuyển gói đồ.", "Không tự mở, kiểm tra hay tiếp xúc với chất nghi vấn.", "Báo ngay cho cha mẹ, giáo viên hoặc người lớn đáng tin cậy.", "Nhờ người lớn thông báo cơ quan chức năng khi có dấu hiệu vi phạm."] },
    motto: "Không thử – Không nhận giữ – Không vận chuyển – Chủ động nói KHÔNG với ma túy.",
    scenario: "Một học sinh được người quen rủ thử thuốc lá điện tử chứa chất không rõ nguồn gốc: “Chỉ thử một lần thôi, không gây nghiện đâu!”. Người khác nhờ em cầm hộ một gói đồ lạ và hứa trả tiền. Em là tuyên truyền viên phòng, chống ma túy.",
    questions: [
      { prompt: "Ma túy gây tác hại gì cho não bộ, hệ thần kinh và sức khỏe? Nêu ít nhất hai tác hại.", rubric: "Nêu tác hại tới hệ thần kinh, trí nhớ, kiểm soát hành vi, sức khỏe thể chất và tinh thần." },
      { prompt: "Vì sao không thử, sử dụng hoặc cầm giữ chất, đồ vật không rõ nguồn gốc theo lời nhờ? Hậu quả có thể là gì?", rubric: "Nhận thức nguy cơ bị lừa gạt, lợi dụng, vi phạm pháp luật, ảnh hưởng bản thân, gia đình, cộng đồng." },
      { prompt: "Có người nói: “Dùng chất gây nghiện một lần không sao, khi nào muốn thì dừng”. Chỉ ra hai điểm sai và vì sao cần cảnh giác.", rubric: "Một lần cũng có thể nguy hiểm hoặc dẫn tới dùng tiếp; chất gây nghiện tạo lệ thuộc nên khó dừng." },
      { prompt: "Bị rủ dùng chất không rõ nguồn gốc hoặc thử ma túy, em xử lí thế nào? Nêu ít nhất 4 việc.", rubric: "Kiên quyết từ chối; rời khỏi tình huống; không nhận, cầm giữ đồ lạ; báo cha mẹ, thầy cô hoặc người lớn tin cậy." },
      { prompt: "Viết thông điệp tối đa 12 từ tuyên truyền phòng, chống ma túy học đường.", rubric: "Ngắn gọn, dễ nhớ, có ý nghĩa cảnh báo và phòng ngừa." }
    ]
  },
  {
    id: "khong-bat-nat",
    title: "Nói không với bạo lực học đường",
    topic: "Tình bạn · Ứng xử văn minh",
    skills: ["Nhận diện kiến thức", "Kiến thức xã hội", "Tư duy và giải quyết vấn đề", "Kĩ năng sống", "Sáng tạo và hành động"],
    scenario: "Một bạn bị đặt biệt danh chế giễu và cô lập; có người ghi hình xô xát rồi đăng mạng. Nhiều người thấy nhưng ngại lên tiếng. Em tham gia nhóm Trường học thân thiện.",
    questions: [
      { prompt: "Bạo lực học đường là gì? Nêu ba biểu hiện.", rubric: "Nhận diện bạo lực thể chất, lời nói, tinh thần hoặc trên mạng." },
      { prompt: "Bạo lực học đường ảnh hưởng ra sao tới người bị hại, người gây ra và cả lớp?", rubric: "Nêu hậu quả đối với sức khỏe, cảm xúc, học tập và môi trường học." },
      { prompt: "Một bạn bị năm người chế giễu, cô lập trên mạng. Đây có thể là bạo lực học đường không? Vì sao?", rubric: "Trả lời có; giải thích hành vi bắt nạt, cô lập trên mạng." },
      { prompt: "Nếu chứng kiến bạn bị bắt nạt, em có thể làm ít nhất bốn việc gì để hỗ trợ an toàn?", rubric: "Không cổ vũ; báo người lớn; hỗ trợ an toàn; không chia sẻ video; động viên bạn." },
      { prompt: "Đề xuất năm việc xây dựng lớp đoàn kết, không có bạo lực.", rubric: "Năm hành động tích cực, cụ thể và thiết thực." }
    ]
  },
  {
    id: "nao-bong-ngo",
    title: "Não bỏng ngô – Lấy lại sự tập trung",
    topic: "Popcorn Brain · Rèn luyện tập trung",
    skills: ["Kiến thức KHTN", "Nhận diện và hiểu biết xã hội", "Tư duy và tính toán", "Kĩ năng tự điều chỉnh", "Sáng tạo và hành động"],
    plan: [3, 5, 3, 4, 5],
    followUp: { prompt: "Em đang đọc sách được 5 phút thì muốn mở điện thoại xem video. Em chọn cách xử lí nào để tiếp tục đọc tập trung trong 20 phút?", principles: ["Nhận diện được điều gì đang gây xao nhãng.", "Biết trì hoãn mong muốn kiểm tra điện thoại.", "Chủ động tạo chỗ học yên tĩnh.", "Kiên trì hoàn thành nhiệm vụ đã đặt ra."] },
    motto: "Giảm lướt vô thức – Tăng trải nghiệm thực – Rèn luyện tập trung mỗi ngày.",
    scenario: "Minh hay xem video ngắn. Khi học, Minh chỉ tập trung được một lúc lại muốn xem tin nhắn, mạng xã hội; đọc văn bản dài thì dễ chán và quên nội dung. Em là thành viên nhóm “Đánh thức não bộ”, giúp Minh nhận diện thói quen và cải thiện khả năng tập trung.",
    questions: [
      { prompt: "Liên tục chuyển từ video này sang video khác, ứng dụng này sang ứng dụng khác ảnh hưởng thế nào tới chú ý và ghi nhớ khi học?", rubric: "Nêu được chú ý dễ bị gián đoạn, khó duy trì tập trung và ghi nhớ khi chuyển đổi liên tục." },
      { prompt: "Nêu 3 biểu hiện của học sinh dùng nội dung số thiếu kiểm soát. Vì sao không vội kết luận một bạn mắc bệnh “Não bỏng ngô”?", rubric: "Nêu biểu hiện như dễ mất tập trung, hay kiểm tra điện thoại, khó kiên trì; hiểu Popcorn Brain là thuật ngữ mô tả, không phải chẩn đoán bệnh." },
      { prompt: "Xem video giải trí giảm từ 3 giờ xuống 1 giờ 30 phút mỗi ngày. a) Mỗi ngày giảm bao nhiêu phút? b) Sau 7 ngày giảm bao nhiêu giờ?", rubric: "a) 90 phút; b) 90 × 7 = 630 phút = 10,5 giờ." },
      { prompt: "Đang học mà muốn xem điện thoại vì có thông báo mới. Nêu 4 việc giúp hạn chế xao nhãng.", rubric: "Tắt thông báo, để điện thoại xa tầm tay, chọn chỗ yên tĩnh, hoàn thành từng nhiệm vụ trong 20 phút." },
      { prompt: "Lập kế hoạch “20 phút tập trung vàng” của em: một nhiệm vụ cụ thể, cách loại bỏ xao nhãng và kết quả muốn đạt.", rubric: "Kế hoạch cụ thể, khả thi, có mục tiêu rõ và kết quả kiểm chứng được." }
    ]
  }
];
