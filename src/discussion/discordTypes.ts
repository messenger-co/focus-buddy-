import type { ModerationCategory, ModerationEngine } from "./moderation.ts";

export type ChannelCategoryId = "general" | "subjects" | "lounge";

export interface DiscordChannel {
  id: string;
  slug: string;
  name: string;
  category: ChannelCategoryId;
  /** One line under the room's name. */
  topic: string;
  /** The question that opens the room. */
  prompt: string;
  /** Beginnings of a first message, for a student who does not know how to start. */
  openers: readonly string[];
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
  /** The same for everything one account has written; an author's id lasts for one visit. */
  writer?: string;
  /** Written by this student, on this device or another. */
  mine?: boolean;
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
  { id: "general", label: "Học cùng nhau" },
  { id: "subjects", label: "Theo môn" },
  { id: "lounge", label: "Giờ nghỉ và nội quy" },
];

/** Where everybody meets: the first in the list, and the one that opens by itself. */
export const MAIN_ROOM = "chung";

export const DISCORD_CHANNELS: DiscordChannel[] = [
  {
    id: MAIN_ROOM,
    slug: "phòng-chung",
    name: "Phòng chung",
    category: "general",
    topic: "Mọi người gặp nhau ở đây.",
    prompt: "Hôm nay của em thế nào?",
    openers: ["Hôm nay mình ", "Chào cả phòng, mình là ", "Có ai đang học không?"],
  },
  {
    id: "tu-hoc",
    slug: "bàn-tự-học",
    name: "Bàn tự học",
    category: "general",
    topic: "Nói việc em sẽ làm, rồi cùng ngồi học.",
    prompt: "20 phút tới em sẽ làm xong việc gì?",
    openers: ["20 phút tới mình sẽ ", "Mình vừa làm xong ", "Ai ngồi học cùng mình không?"],
  },
  {
    id: "go-bai",
    slug: "cùng-gỡ-bài",
    name: "Cùng gỡ bài",
    category: "general",
    topic: "Kẹt ở đâu, hỏi ở đó.",
    prompt: "Em đang kẹt ở bước nào?",
    openers: ["Đề bài cho biết ", "Mình đã thử ", "Mình kẹt ở chỗ "],
  },
  {
    id: "meo-hoc",
    slug: "mẹo-học-tập",
    name: "Mẹo học tập",
    category: "general",
    topic: "Cách ghi chép, ghi nhớ và giữ tập trung.",
    prompt: "Cách nào giúp em nhớ bài lâu hơn?",
    openers: ["Mình nhớ bài nhờ ", "Mình giữ tập trung bằng cách ", "Có bạn nào đã thử "],
  },
  {
    id: "on-thi",
    slug: "ôn-thi",
    name: "Ôn thi",
    category: "general",
    topic: "Lịch ôn, cách ôn và nhắc nhau nghỉ.",
    prompt: "Tuần này em ôn những phần nào?",
    openers: ["Tuần này mình ôn ", "Phần mình hay quên là ", "Mình chia lịch ôn thế này: "],
  },
  {
    id: "toan",
    slug: "toán-học",
    name: "Toán học",
    category: "subjects",
    topic: "Hỏi bài và góp ý từng bước giải.",
    prompt: "Bài toán nào đang làm khó em?",
    openers: ["Đề bài là ", "Mình làm được đến bước ", "Mình chưa hiểu vì sao "],
  },
  {
    id: "khoa-hoc",
    slug: "khoa-học",
    name: "Khoa học",
    category: "subjects",
    topic: "Vật lý, Hóa học và Sinh học.",
    prompt: "Hiện tượng nào em muốn hiểu rõ hơn?",
    openers: ["Vì sao ", "Mình nghĩ là do ", "Công thức này dùng khi nào: "],
  },
  {
    id: "tieng-anh",
    slug: "tiếng-anh",
    name: "Tiếng Anh",
    category: "subjects",
    topic: "Từ mới, ngữ pháp và cách viết câu.",
    prompt: "Hôm nay của em thế nào? Kể bằng hai câu tiếng Anh.",
    openers: ["Today I ", "Câu này viết đúng chưa: ", "Từ này nghĩa là gì: "],
  },
  {
    id: "doc-sach",
    slug: "góc-văn-học",
    name: "Góc văn học",
    category: "subjects",
    topic: "Cảm nhận tác phẩm, dàn ý và sách hay.",
    prompt: "Cuốn sách nào làm em nhớ mãi?",
    openers: ["Mình vừa đọc ", "Đoạn mình thích nhất là ", "Dàn ý của mình là "],
  },
  {
    id: "so-thich",
    slug: "sở-thích-giờ-nghỉ",
    name: "Sở thích giờ nghỉ",
    category: "lounge",
    topic: "Âm nhạc, thể thao, vẽ, cờ và câu lạc bộ.",
    prompt: "Giờ nghỉ em làm gì cho đỡ mỏi mắt?",
    openers: ["Giờ nghỉ mình hay ", "Mình đang tập ", "Có bạn nào cũng thích "],
  },
  {
    id: "noi-quy",
    slug: "nội-quy-nhóm",
    name: "Nội quy",
    category: "lounge",
    topic: "Bốn điều giữ phòng an toàn cho mọi người.",
    prompt: "Bốn điều cần giữ khi vào phòng",
    openers: ["Cho mình hỏi về nội quy: "],
  },
];

/** The four rules, shown as a list in the rules room. */
export const HOUSE_RULES = [
  "Tôn trọng bạn học. Không nói tục, không miệt thị, không đe dọa.",
  "Không gửi số điện thoại, địa chỉ, mật khẩu hay đường liên kết.",
  "Không nói về chất kích thích hay nội dung 18+.",
  "Gợi ý cách giải từng bước, không chép hộ đáp án.",
] as const;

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
      body: HOUSE_RULES.join(" "),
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
