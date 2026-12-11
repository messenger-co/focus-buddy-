import type { StudyMode } from "../../supabase/functions/chat/modes";
export type { StudyMode };

interface Mode {
  vi: string;
  prompt: string;
  example: string;
}
export const modes: Record<StudyMode, Mode> = {
  tutor: {
    vi: "Gia sư học tập",
    prompt: "Giúp mình bắt đầu học",
    example:
      "Chọn một khái niệm trong bài hôm nay. Thử giải thích nó bằng một câu, rồi ghi lại chỗ bạn còn băn khoăn.",
  },
  homework: {
    vi: "Gỡ bài tập",
    prompt: "Mình chưa biết bắt đầu giải bài này từ đâu.",
    example:
      "Chia trang giấy thành hai cột **Đã biết** và **Cần tìm**. Ghi các dữ kiện vào cột đầu và thử nối một dữ kiện với câu hỏi.",
  },
  simple: {
    vi: "Giải thích dễ hiểu",
    prompt: "Giải thích lực ma sát bằng một ví dụ đời thường.",
    example:
      "Khi đẩy quyển sách trên bàn, sách chậm dần vì mặt bàn tác dụng lực ma sát ngược chiều trượt. Thử so sánh với khi đẩy trên khăn vải.",
  },
  steps: {
    vi: "Học từng bước",
    prompt: "Hướng dẫn mình từng bước giải phương trình bậc nhất.",
    example:
      "Với **2x + 3 = 11**:\n1. Trừ 3 ở cả hai vế.\n2. Chia cả hai vế cho 2.\n3. Thay nghiệm vào biểu thức ban đầu để kiểm tra.",
  },
  revision: {
    vi: "Ôn tập",
    prompt: "Giúp mình tự kiểm tra sau khi đọc xong một chương.",
    example:
      "Gấp sách lại và ghi ba ý bạn nhớ nhất. Mở sách để kiểm tra, sau đó tự đặt một câu hỏi về phần còn thiếu.",
  },
  quiz: {
    vi: "Tạo câu đố",
    prompt: "Tạo ba câu hỏi tự kiểm tra về quang hợp.",
    example:
      "1. Cây dùng nguồn năng lượng nào để quang hợp?\n2. Hai chất đầu vào là gì?\n3. Khí nào được giải phóng?\n\n**Tự đối chiếu** — Ánh sáng, nước và CO₂, khí O₂.",
  },
  cards: {
    vi: "Tạo thẻ ghi nhớ",
    prompt: "Tạo thẻ ghi nhớ cho vòng tuần hoàn nước.",
    example:
      "**Mặt trước** — Khi nào gọi là bay hơi?\n**Mặt sau** — Khi nước lỏng chuyển thành hơi nước.\n\n**Mặt trước** — Khi nào có ngưng tụ?\n**Mặt sau** — Khi hơi nước chuyển thành giọt nước.",
  },
  planner: {
    vi: "Lập kế hoạch học",
    prompt: "Mình có 30 phút để ôn bài. Hãy giúp mình chia thời gian.",
    example:
      "- 5 phút chọn chủ đề và ghi mục tiêu.\n- 15 phút làm bài hoặc đọc có ghi chú.\n- 5 phút nghỉ.\n- 5 phút tự kiểm tra.",
  },
  coding: {
    vi: "Bạn học lập trình",
    prompt: "Giải thích vòng lặp Python bằng ví dụ ngắn.",
    example:
      "Vòng lặp lặp lại một nhóm lệnh. Thử dự đoán kết quả trước khi chạy.\n\n```python\nfor n in range(1, 4):\n    print(n * n)\n```",
  },
  writing: {
    vi: "Bạn học viết",
    prompt: "Giúp mình viết một đoạn văn có luận điểm rõ ràng.",
    example:
      "Viết một câu nêu ý chính. Chọn một ví dụ cụ thể. Kết lại bằng câu giải thích vì sao ví dụ đó chứng minh ý của bạn.",
  },
  coach: {
    vi: "Động lực học tập",
    prompt: "Hôm nay mình hơi mệt",
    example:
      "Mệt một chút cũng không sao. Bạn thử thả lỏng vai, uống nước và hít thở chậm vài nhịp nhé. Khi sẵn sàng, chọn một việc thật nhỏ để bắt đầu.",
  },
};
