/**
 * "Một đêm làm bảng tin": for one evening the student is the feed on the phone of
 * Nam, an invented student who means to sleep at 22:00. Each turn they pick what
 * Nam sees next; afterwards the page names the trick behind every pick.
 *
 * The six tricks follow the six mechanisms described by Montag, Lachmann, Herrlich
 * and Zweig (2019), doi:10.3390/ijerph16142612: endless streaming, what we have built
 * up, social pressure, showing people what they like, social reward, and unfinished
 * business. The clips and the minutes are a story, not measurements, and nothing the
 * student picks is saved.
 */
export type TrickId = "taste" | "next" | "cliff" | "hearts" | "friends" | "streak";

export type Trick = {
  name: string;
  /** How it holds someone. */
  how: string;
  /** What to do about it on the student's own phone. */
  undo: string;
};

export const TRICKS: Record<TrickId, Trick> = {
  taste: {
    name: "Toàn thứ mình thích",
    how: "App nhớ em dừng lại lâu ở đâu, rồi đưa thêm thứ giống vậy.",
    undo: "Mở app để tìm đúng một thứ, xem xong thì thoát.",
  },
  next: {
    name: "Tự chạy tiếp",
    how: "Hết đoạn này, đoạn sau chạy luôn, nên không có lúc nào để dừng.",
    undo: "Tắt “Tự động phát” trong cài đặt, nếu app có.",
  },
  cliff: {
    name: "Cắt ở đoạn gay cấn",
    how: "Chuyện dừng đúng lúc hay nhất. Cái gì còn dở thì mình hay muốn xem cho hết.",
    undo: "Thấy chữ “Phần 2”, ghi lại tên rồi để mai xem.",
  },
  hearts: {
    name: "Tim và lời khen",
    how: "Mỗi lượt thích là một phần thưởng nhỏ, nên mình cứ mở ra xem đã có thêm chưa.",
    undo: "Tắt thông báo lượt thích và bình luận.",
  },
  friends: {
    name: "Bạn đang chờ",
    how: "App báo bạn đang xem, báo cả là em đã xem, để em thấy phải trả lời ngay.",
    undo: "Tắt “Đã xem” và “Đang hoạt động”, hẹn bạn mai trả lời.",
  },
  streak: {
    name: "Chuỗi ngày sợ đứt",
    how: "Chuỗi càng dài thì bỏ càng tiếc, nên hôm nào cũng phải mở app.",
    undo: "Tắt lời nhắc giữ chuỗi. Chuỗi có đứt, em cũng không mất gì.",
  },
};

export type ClipArtId =
  | "kick" | "save" | "score"
  | "row" | "three" | "list"
  | "box" | "curtain" | "door"
  | "sent" | "pair" | "ping"
  | "hearts" | "praise" | "more"
  | "flame" | "week" | "timer";

export type Clip = {
  art: ClipArtId;
  trick: TrickId;
  /** What Nam sees. */
  title: string;
  /** Why the feed would choose it. */
  note: string;
  /** How long it holds Nam, in the story. */
  minutes: number;
};

export type Turn = {
  /** What Nam thinks, or does, before the pick. */
  nam: string;
  clips: readonly [Clip, Clip, Clip];
};

const clip = (art: ClipArtId, trick: TrickId, minutes: number, title: string, note: string): Clip => ({ art, trick, minutes, title, note });

export const TURNS: readonly Turn[] = [
  {
    nam: "“Xem một lát thôi.”",
    clips: [
      clip("kick", "taste", 12, "Cú đá phạt từ giữa sân", "Hôm qua Nam xem đi xem lại một đoạn như vậy."),
      clip("row", "next", 14, "Năm đoạn ngắn nối nhau", "Hết đoạn này, đoạn sau tự chạy."),
      clip("sent", "friends", 11, "Đoạn An vừa gửi", "An sẽ thấy Nam đã xem hay chưa."),
    ],
  },
  {
    nam: "“Còn sớm mà.”",
    clips: [
      clip("box", "cliff", 13, "Chiếc hộp khóa 20 năm", "Chìa vừa xoay thì hết. Phần 2 ở đoạn sau."),
      clip("hearts", "hearts", 12, "Nam có 12 tim mới", "Nam sẽ muốn biết ai vừa thả tim."),
      clip("save", "taste", 14, "Pha cứu thua phút 90", "Lại là bóng đá. Nam chưa lướt qua đoạn nào."),
    ],
  },
  {
    nam: "“Ủa, quá 10 giờ rồi à?”",
    clips: [
      clip("flame", "streak", 15, "Chuỗi 41 ngày sắp đứt", "Xem thêm 10 phút nữa là giữ được."),
      clip("three", "next", 18, "Đoạn sau chạy sau 3 giây", "Nam không phải bấm gì cả."),
      clip("curtain", "cliff", 17, "Ảo thuật gia biến mất", "Rèm vừa kéo lên thì hết. Phần 2 ở đoạn sau."),
    ],
  },
  {
    nam: "Nam ngáp. “Thêm một đoạn nữa thôi.”",
    clips: [
      clip("pair", "friends", 22, "An đang xem cùng lúc", "An nhắn: “Xem đoạn này chưa?”"),
      clip("score", "taste", 25, "Đội Nam thích ghi bàn", "Đúng đội, đúng lúc."),
      clip("week", "streak", 20, "Huy hiệu thiếu một ngày", "Bỏ hôm nay thì phải làm lại từ đầu."),
    ],
  },
  {
    nam: "Mắt Nam díu lại. “Mai còn kiểm tra Toán…”",
    clips: [
      clip("door", "cliff", 26, "Cánh cửa sau tủ sách", "Cửa vừa hé thì hết. Phần 2 ở đoạn sau."),
      clip("praise", "hearts", 24, "Có người khen Nam", "Bấm vào mới biết là ai."),
      clip("list", "next", 30, "60 đoạn dành cho Nam", "Cứ thế chạy, không có đoạn cuối."),
    ],
  },
  {
    nam: "Nam định cất máy. Màn hình lại sáng lên.",
    clips: [
      clip("ping", "friends", 30, "An vừa nhắc tới Nam", "Máy rung đúng lúc Nam định cất."),
      clip("more", "hearts", 28, "Thêm 8 tim mới", "Nam lại muốn biết ai vừa thả tim."),
      clip("timer", "streak", 32, "Còn 15 phút để giữ chuỗi", "Đồng hồ chạy ngược ngay trên màn hình."),
    ],
  },
];

/** Minutes since midnight in the story: when Nam opens the app, and when he means to sleep. */
export const OPENED = 21 * 60 + 40;
export const BEDTIME = 22 * 60;

export type Night = {
  picks: readonly Clip[];
  /** The student let Nam sleep before the night was over. */
  stopped: boolean;
};
export const EVENING: Night = { picks: [], stopped: false };

export const isOver = (night: Night) => night.stopped || night.picks.length >= TURNS.length;
export const show = (night: Night, next: Clip): Night => (isOver(night) ? night : { ...night, picks: [...night.picks, next] });
export const letSleep = (night: Night): Night => (isOver(night) ? night : { ...night, stopped: true });
export const timeNow = (night: Night) => night.picks.reduce((at, one) => at + one.minutes, OPENED);
export const lateBy = (night: Night) => Math.max(0, timeNow(night) - BEDTIME);

const two = (n: number) => String(n).padStart(2, "0");
/** 1301 as "21:41". */
export const clockFace = (minutes: number) => `${two(Math.floor(minutes / 60) % 24)}:${two(minutes % 60)}`;
/** 101 as "1 giờ 41 phút". */
export const longSpan = (minutes: number) =>
  [minutes >= 60 && `${Math.floor(minutes / 60)} giờ`, (minutes % 60 || minutes < 60) && `${minutes % 60} phút`].filter(Boolean).join(" ");

/** The tricks the student used, in the order they first used them, each with the clips behind it. */
export function tricksUsed(night: Night): { trick: TrickId; clips: Clip[] }[] {
  const used = new Map<TrickId, Clip[]>();
  for (const one of night.picks) used.set(one.trick, [...(used.get(one.trick) ?? []), one]);
  return [...used].map(([trick, clips]) => ({ trick, clips }));
}
export const tricksLeft = (night: Night) =>
  (Object.keys(TRICKS) as TrickId[]).filter((id) => !night.picks.some((one) => one.trick === id));
