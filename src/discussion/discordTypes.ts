import type { ModerationCategory, ModerationEngine } from "./moderation.ts";

export type ChannelCategoryId = "general" | "subjects" | "lounge";

export interface DiscordChannel {
  id: string;
  slug: string;
  name: string;
  category: ChannelCategoryId;
  topic: string;
  prompt: string;
  readOnly?: boolean;
}

export interface StudentPresence {
  clientId: string;
  alias: string;
  className: string;
  buddy: string;
  status: "focusing" | "solving" | "break";
  channelId: string;
  isBot?: boolean;
  roleLabel?: string;
}

export interface DiscordMessage {
  id: string;
  channelId: string;
  authorId: string;
  alias: string;
  className: string;
  buddy: string;
  roleLabel?: string;
  body: string;
  createdAt: string;
  pinned: boolean;
  replyTo?: {
    id: string;
    alias: string;
    excerpt: string;
  } | null;
  reactions: Record<string, string[]>;
  moderation: {
    engine: ModerationEngine;
    category: ModerationCategory;
    label: string;
  };
}

export interface ModerationLogEntry {
  id: string;
  channelId: string;
  alias: string;
  decision: "allow" | "block";
  category: ModerationCategory;
  reason: string;
  engine: ModerationEngine;
  createdAt: string;
}

export interface ModerationStatusInfo {
  groqConfigured: boolean;
  engine: ModerationEngine;
  model: string;
  checkedCount: number;
  blockedCount: number;
}

export const CHANNEL_CATEGORIES: { id: ChannelCategoryId; label: string }[] = [
  { id: "general", label: "CHUNG & TỰ HỌC" },
  { id: "subjects", label: "MÔN HỌC & GỠ BÀI" },
  { id: "lounge", label: "GIỜ NGHỈ & CỘNG ĐỒNG" },
];

export const DISCORD_CHANNELS: DiscordChannel[] = [
  {
    id: "noi-quy",
    slug: "nội-quy-nhóm",
    name: "Nội quy nhóm",
    category: "general",
    topic: "Quy tắc ứng xử học đường & cơ chế kiểm duyệt tự động bằng Groq AI.",
    prompt: "Đọc nhanh 4 nguyên tắc an toàn trước khi trao đổi cùng các bạn.",
  },
  {
    id: "tu-hoc",
    slug: "bàn-tự-học",
    name: "Bàn tự học",
    category: "general",
    topic: "Đặt mục tiêu phiên Pomodoro hôm nay và cập nhật tiến độ cùng nhau.",
    prompt: "Viết một mục tiêu có thể hoàn thành trong 25 phút tới.",
  },
  {
    id: "meo-hoc",
    slug: "mẹo-học-tập",
    name: "Mẹo học tập",
    category: "general",
    topic: "Chia sẻ cách ghi chép Cornell, sơ đồ tư duy và phương pháp giữ tập trung.",
    prompt: "Chia sẻ một cách ôn bài giúp bạn nhớ lâu hơn.",
  },
  {
    id: "toan",
    slug: "toán-học",
    name: "Toán học",
    category: "subjects",
    topic: "Thảo luận đại số, hình học, cách chứng minh và kiểm tra bước giải.",
    prompt: "Nêu đề bài và bước bạn đã thử để các bạn cùng góp ý.",
  },
  {
    id: "khoa-hoc",
    slug: "khoa-học",
    name: "Khoa học",
    category: "subjects",
    topic: "Vật lý, Hóa học, Sinh học — giải thích hiện tượng và ôn công thức.",
    prompt: "Đặt câu hỏi về một hiện tượng hoặc bài tập Khoa học tự nhiên.",
  },
  {
    id: "tieng-anh",
    slug: "tiếng-anh",
    name: "Tiếng Anh",
    category: "subjects",
    topic: "Luyện từ vựng, ngữ pháp, viết đoạn văn và sửa lỗi diễn đạt.",
    prompt: "Thử viết 2–3 câu tiếng Anh về chủ đề đang học để cả nhóm góp ý.",
  },
  {
    id: "doc-sach",
    slug: "góc-văn-học",
    name: "Góc văn học",
    category: "subjects",
    topic: "Cảm nhận tác phẩm, lập dàn ý nghị luận và chia sẻ sách hay.",
    prompt: "Giới thiệu một cuốn sách hoặc đoạn văn khiến bạn ấn tượng.",
  },
  {
    id: "go-bai",
    slug: "cùng-gỡ-bài",
    name: "Cùng gỡ bài",
    category: "subjects",
    topic: "Hỏi bài tập khó theo từng bước — gợi ý hướng đi, không chép hộ.",
    prompt: "Tách bài thành: dữ kiện đã cho, điều cần tìm và chỗ bạn đang vướng.",
  },
  {
    id: "on-thi",
    slug: "ôn-thi",
    name: "Ôn thi",
    category: "subjects",
    topic: "Lập lịch ôn thi giữa kỳ, cuối kỳ và nhắc nhau nghỉ giải lao hợp lý.",
    prompt: "Chia sẻ lịch ôn thi tuần này để cùng giữ kỷ luật.",
  },
  {
    id: "so-thich",
    slug: "sở-thích-giờ-nghỉ",
    name: "Sở thích giờ nghỉ",
    category: "lounge",
    topic: "Thư giãn 5 phút sau phiên học: âm nhạc, thể thao, vẽ, cờ vua, câu lạc bộ.",
    prompt: "Giờ nghỉ giữa các phiên học bạn thường làm gì để đỡ mỏi mắt?",
  },
];

export const REACTION_EMOJIS = ["👍", "💡", "🎯", "🔥", "❤️"] as const;

export const STUDENT_STATUS_LABELS: Record<StudentPresence["status"], string> = {
  focusing: "Đang tập trung",
  solving: "Đang giải bài",
  break: "Giờ nghỉ 5 phút",
};

export const CLASS_OPTIONS = [
  "6A",
  "6B",
  "7A",
  "7B",
  "8A",
  "8B",
  "8C",
  "9A",
  "9B",
  "THCS",
] as const;

export function createInitialMessages(): Record<string, DiscordMessage[]> {
  const now = Date.now();
  const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

  const map: Record<string, DiscordMessage[]> = {};
  for (const ch of DISCORD_CHANNELS) {
    map[ch.id] = [];
  }

  map["noi-quy"] = [
    {
      id: "seed-rules-1",
      channelId: "noi-quy",
      authorId: "system-automod",
      alias: "Groq AutoMod",
      className: "Hệ thống",
      buddy: "owl",
      roleLabel: "Kiểm duyệt AI",
      body: "Chào mừng các bạn học sinh THCS Đồng Giao đến với Nhóm Thảo Luận Focus Buddy! Mọi tin nhắn gửi vào các kênh đều được hệ thống kiểm duyệt tự động (sử dụng khóa Groq chuyên biệt) rà soát theo thời gian thực để giữ không gian học tập văn minh.",
      createdAt: ago(90),
      pinned: true,
      replyTo: null,
      reactions: { "👍": ["seed-1", "seed-2", "seed-3"], "🎯": ["seed-4"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Thông báo hệ thống",
      },
    },
    {
      id: "seed-rules-2",
      channelId: "noi-quy",
      authorId: "system-admin",
      alias: "Ban Điều Hành",
      className: "THCS Đồng Giao",
      buddy: "fox",
      roleLabel: "Điều hành",
      body: "4 nguyên tắc nhóm: (1) Tôn trọng bạn học, không dùng từ ngữ công kích hay nói tục. (2) Không chia sẻ số điện thoại, địa chỉ nhà, mật khẩu hay liên kết ngoài. (3) Gợi ý cách giải từng bước thay vì chép đáp án. (4) Dùng nút Báo cáo nếu thấy nội dung cần kiểm tra lại.",
      createdAt: ago(85),
      pinned: true,
      replyTo: null,
      reactions: { "👍": ["seed-1", "seed-5"], "💡": ["seed-2"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Thông báo hệ thống",
      },
    },
  ];

  map["tu-hoc"] = [
    {
      id: "seed-tuhoc-1",
      channelId: "tu-hoc",
      authorId: "seed-minh",
      alias: "Minh 8A",
      className: "8A",
      buddy: "fox",
      body: "Mục tiêu tối nay của mình: hoàn thành 2 phiên Pomodoro 25 phút cho đề cương Toán chương Hàm số, sau đó nghỉ 10 phút rồi đọc lại bài Văn.",
      createdAt: ago(38),
      pinned: true,
      replyTo: null,
      reactions: { "🎯": ["seed-2", "seed-3"], "🔥": ["seed-4"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
    {
      id: "seed-tuhoc-2",
      channelId: "tu-hoc",
      authorId: "seed-linh",
      alias: "Linh 9A",
      className: "9A",
      buddy: "owl",
      body: "Mình vừa bật nhạc Lo-fi không lời và cất điện thoại ra bàn khác theo thử thách Popcorn Brain Reset. Cảm giác làm đề nhanh hơn hẳn!",
      createdAt: ago(21),
      pinned: false,
      replyTo: {
        id: "seed-tuhoc-1",
        alias: "Minh 8A",
        excerpt: "Mục tiêu tối nay của mình: hoàn thành 2 phiên Pomodoro 25 phút cho đề cương Toán...",
      },
      reactions: { "💡": ["seed-1", "seed-5"], "👍": ["seed-3"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["toan"] = [
    {
      id: "seed-toan-1",
      channelId: "toan",
      authorId: "seed-huy",
      alias: "Huy 8B",
      className: "8B",
      buddy: "panda",
      body: "Khi chứng minh hai tam giác đồng dạng theo trường hợp c.g.c, mọi người nhớ kiểm tra kỹ góc xen giữa hai cạnh tỉ lệ nhé — hôm trước mình nhầm góc kề nên bị trừ điểm.",
      createdAt: ago(45),
      pinned: true,
      replyTo: null,
      reactions: { "💡": ["seed-1", "seed-2", "seed-4"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["khoa-hoc"] = [
    {
      id: "seed-kh-1",
      channelId: "khoa-hoc",
      authorId: "seed-thao",
      alias: "Thảo 8C",
      className: "8C",
      buddy: "cat",
      body: "Ai có mẹo nhớ nhanh hóa trị của các nguyên tố phổ biến trong Khoa học tự nhiên không? Mình đang tóm tắt thành bảng ngắn để dán góc học tập.",
      createdAt: ago(52),
      pinned: false,
      replyTo: null,
      reactions: { "👍": ["seed-2"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["tieng-anh"] = [
    {
      id: "seed-en-1",
      channelId: "tieng-anh",
      authorId: "seed-an",
      alias: "An 7B",
      className: "7B",
      buddy: "penguin",
      body: "Today's mini challenge: Viết 1 câu dùng thì Hiện tại hoàn thành (Present Perfect) về thói quen học tập của bạn. Ví dụ: I have studied without checking my phone for 30 minutes!",
      createdAt: ago(30),
      pinned: true,
      replyTo: null,
      reactions: { "🔥": ["seed-1", "seed-3"], "👍": ["seed-2"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["doc-sach"] = [
    {
      id: "seed-van-1",
      channelId: "doc-sach",
      authorId: "seed-linh",
      alias: "Linh 9A",
      className: "9A",
      buddy: "owl",
      body: "Mỗi tối trước khi ngủ mình đọc 15 trang sách giấy thay vì lướt video ngắn. Bạn nào đang đọc cuốn hay chia sẻ tựa sách vào đây nhé!",
      createdAt: ago(60),
      pinned: true,
      replyTo: null,
      reactions: { "❤️": ["seed-1", "seed-2"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["go-bai"] = [
    {
      id: "seed-gobai-1",
      channelId: "go-bai",
      authorId: "seed-khanh",
      alias: "Khánh 8A",
      className: "8A",
      buddy: "dragon",
      body: "Gợi ý khi đăng câu hỏi gỡ bài: ghi rõ (1) Đề bài rút gọn, (2) Bước bạn đã làm được, (3) Điểm bạn đang vướng để các bạn gợi ý đúng trọng tâm.",
      createdAt: ago(70),
      pinned: true,
      replyTo: null,
      reactions: { "🎯": ["seed-1", "seed-4"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["meo-hoc"] = [
    {
      id: "seed-meo-1",
      channelId: "meo-hoc",
      authorId: "seed-minh",
      alias: "Minh 8A",
      className: "8A",
      buddy: "fox",
      body: "Phương pháp Active Recall: học xong 1 mục thì gấp vở lại, viết 3 ý chính ra nháp rồi mới mở sách kiểm tra. Đỡ buồn ngủ hơn đọc đi đọc lại nhiều lần.",
      createdAt: ago(40),
      pinned: true,
      replyTo: null,
      reactions: { "💡": ["seed-1", "seed-2", "seed-3"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["on-thi"] = [
    {
      id: "seed-onthi-1",
      channelId: "on-thi",
      authorId: "seed-linh",
      alias: "Linh 9A",
      className: "9A",
      buddy: "owl",
      body: "Tuần này mình chia lịch ôn 2 môn mỗi tối: 45 phút môn chính + nghỉ 10 phút + 30 phút môn phụ, không thức quá 22h30.",
      createdAt: ago(33),
      pinned: false,
      replyTo: null,
      reactions: { "🎯": ["seed-2"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  map["so-thich"] = [
    {
      id: "seed-sothich-1",
      channelId: "so-thich",
      authorId: "seed-an",
      alias: "An 7B",
      className: "7B",
      buddy: "penguin",
      body: "Giờ nghỉ giữa 2 phiên học mình hay chơi 1 ván Cờ vua hoặc giải 1 ô Sudoku trong mục Trò chơi để tỉnh táo mà không bị cuốn vào mạng xã hội.",
      createdAt: ago(25),
      pinned: false,
      replyTo: null,
      reactions: { "🔥": ["seed-1"], "👍": ["seed-3"] },
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Đã kiểm duyệt",
      },
    },
  ];

  return map;
}
