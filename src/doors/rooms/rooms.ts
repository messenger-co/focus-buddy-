import type { ComponentType } from "react";
import type { DoorId } from "../doors";
import BlindSpot from "./BlindSpot";
import Counting from "./Counting";
import Fifteen from "./Fifteen";
import Inks from "./Inks";
import LongLook from "./LongLook";
import type { Play } from "./play";
import Street from "./Street";
import Switching from "./Switching";

export type Room = {
  Play: ComponentType<Play>;
  /** What has just happened, in plain words; every fact in it stands in the source. */
  why: string[];
  /** A question to take along. The site does not answer it. */
  ask: string;
  source: string;
};

export const ROOMS: Record<DoorId, Room> = {
  thuyen: {
    Play: Counting,
    why: [
      "Mắt em có nhìn về phía chiếc thuyền, nhưng sự chú ý đang bận đếm nên đầu óc bỏ qua nó.",
      "Năm 1999, hai nhà tâm lý học cho người xem đếm số lần chuyền bóng trong một đoạn phim. Một người mặc đồ khỉ đột đi vào giữa sân, vỗ ngực rồi đi ra. Một nửa người xem không hề thấy.",
    ],
    ask: "Lúc vừa học vừa để ý điện thoại, em đang bỏ lỡ chiếc thuyền nào?",
    source: "Simons và Chabris (1999), tạp chí Perception",
  },
  "dong-ho": {
    Play: Fifteen,
    why: [
      "Trong đầu không có chiếc đồng hồ nào cả. Em đo giờ bằng chính sự chú ý của mình.",
      "Gộp 117 thí nghiệm lại, các nhà nghiên cứu thấy: khi đầu óc bận xử lý nhiều thứ, người ta thường tưởng thời gian trôi ít hơn thật. Có khi vì thế mà định xem một chút, ngẩng lên đã muộn.",
    ],
    ask: "Lần gần nhất em lướt quá giờ định trước là bao lâu?",
    source: "Block, Hancock và Zakay (2010), tạp chí Acta Psychologica",
  },
  "hai-viec": {
    Play: Switching,
    why: [
      "Cả hai vòng đều là mười lần chạm. Vòng sau thường lâu hơn, vì mỗi lần đổi từ số sang chữ, đầu óc phải cất luật cũ đi rồi gọi luật mới ra.",
      "Phần thời gian mất thêm ấy có tên riêng: cái giá của việc chuyển đổi. Người ta vẫn phải trả nó, kể cả khi biết trước lúc nào phải đổi.",
    ],
    ask: "Một tin nhắn giữa giờ làm bài bắt em đổi luật mấy lần?",
    source: "Rogers và Monsell (1995), Journal of Experimental Psychology: General",
  },
  "mau-chu": {
    Play: Inks,
    why: [
      "Em đọc chữ đã nhiều năm, nên việc đọc thành tự động: mắt chạm vào là đọc xong, dù em không muốn.",
      "Muốn chọn đúng màu mực, em phải kìm việc đọc lại, và kìm thì tốn thời gian. John Ridley Stroop đo chuyện này năm 1935, và phép thử mang tên ông từ đó.",
    ],
    ask: "Có thứ gì trên điện thoại mà tay em bấm vào trước khi em kịp nghĩ không?",
    source: "Stroop (1935), Journal of Experimental Psychology",
  },
  "cua-so": {
    Play: Street,
    why: [
      "Bình thường, chỗ nào thay đổi thì tự gọi mắt em tới. Lớp nháy che mất lời gọi ấy, nên em phải dò từng ô một.",
      "Thấy cả bức tranh không có nghĩa là để ý hết bức tranh. Chỉ chỗ nào được chú ý tới, đầu óc mới giữ lại đủ rõ để biết nó vừa đổi.",
    ],
    ask: "Trên đường đi học sáng nay có gì mới mà em chưa nhận ra?",
    source: "Rensink, O’Regan và Clark (1997), tạp chí Psychological Science",
  },
  "diem-mu": {
    Play: BlindSpot,
    why: [
      "Ở chỗ dây thần kinh đi ra khỏi mắt không có tế bào nào nhìn được. Mắt nào cũng có một chỗ như vậy, nhưng đầu óc lấy cảnh xung quanh tô vào, nên bình thường em không hay biết.",
      "Edme Mariotte, người tìm ra điểm mù, kể lại điều này trong một lá thư năm 1668. Ông dán hai mảnh giấy lên tường rồi lùi dần, tới khi một mảnh biến mất.",
    ],
    ask: "Còn điều gì em tin là mình thấy rõ, mà thật ra đầu óc tự điền vào?",
    source: "Mariotte (1668), thư gửi Pecquet",
  },
  "nhin-lau": {
    Play: LongLook,
    why: [
      "Chỗ chấm tím vừa tắt để lại trong mắt một vệt màu ngược lại, là xanh. Các vệt nối nhau thành một chấm xanh chạy vòng, dù trong hình không có.",
      "Khi mắt đứng yên, những hình mờ ở rìa nhạt dần rồi biến mất, dù chúng vẫn ở đó. Đầu óc quen với thứ không thay đổi và thôi báo cho em biết.",
    ],
    ask: "Thứ gì ở quanh em mỗi ngày mà em nhìn quen tới mức không còn thấy nữa?",
    source: "Hình do Jeremy Hinton nghĩ ra; hiện tượng mờ dần mang tên Troxler",
  },
};
