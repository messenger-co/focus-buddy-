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
  const map: Record<string, DiscordMessage[]> = {};
  for (const ch of DISCORD_CHANNELS) {
    map[ch.id] = [];
  }

  map["noi-quy"] = [
    {
      id: "seed-rules-1",
      channelId: "noi-quy",
      authorId: "system-admin",
      alias: "Nội quy THCS Đồng Giao",
      className: "THCS Đồng Giao",
      buddy: "owl",
      roleLabel: "Nội quy",
      body: "4 nguyên tắc phòng thảo luận: (1) Tôn trọng bạn học, không nói tục, không miệt thị hay đe dọa. (2) Không chia sẻ số điện thoại, địa chỉ, mật khẩu hay liên kết ngoài. (3) Không bàn luận về chất kích thích hay nội dung 18+. (4) Gợi ý cách giải từng bước thay vì chép đáp án.",
      createdAt: new Date(Date.now() - 60 * 60_000).toISOString(),
      pinned: true,
      replyTo: null,
      reactions: {},
      moderation: {
        engine: "rules",
        category: "safe",
        label: "Thông báo nhóm",
      },
    },
  ];

  return map;
}
