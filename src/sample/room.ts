import { createInitialMessages, type DiscordMessage, type StudentPresence } from "../discussion/discordTypes";

/** What the discussion room has kept in the browser, and who sits in it (src/discussion/useDiscordDiscussion.ts). */
export const ROOM_KEY = "focus-buddy-discord-messages-v1";
export const ROOM_PROFILE_KEY = "focus-buddy-discord-profile-v1";

type Line = [room: string, who: string, of: string, buddy: string, minutesAgo: number, body: string, liked?: Record<string, number>, answers?: string];
/** Talk between made-up students, under nicknames. */
const LINES: readonly Line[] = [
  ["chung", "Tường Linh", "8A", "cat", 210, "Hôm nay lớp mình thắp được bao nhiêu đèn rồi nhỉ?"],
  ["chung", "Hoàng Phúc", "8A", "dragon", 204, "Sáu mươi ba. Còn ba mươi bảy phiên nữa là sáng cả phố!", { "🔥": 6 }, "Tường Linh"],
  ["chung", "Hà My", "8A", "axolotl", 48, "Tối nay 7 giờ ai rảnh thì cùng ngồi 20 phút nha. Mình làm bài Địa.", { "👍": 5 }],
  ["chung", "Khánh Chi", "8A", "cat", 41, "Mình tham gia. Cất điện thoại vào cặp trước cho chắc.", { "🎯": 2 }, "Hà My"],
  ["tu-hoc", "Khánh Chi", "8A", "cat", 96, "20 phút tới mình tóm tắt bài Sử, hẹn gặp lại sau khi chuông reo."],
  ["tu-hoc", "Quốc Huy", "8A", "owl", 92, "Mình cũng vào học đây, làm bài đoán rồi đo.", { "🔥": 2 }],
  ["tu-hoc", "Khánh Chi", "8A", "cat", 70, "Xong rồi. Hôm nay mình chỉ nghĩ tới điện thoại hai lần, tuần trước là sáu lần.", { "👍": 4, "🎯": 1 }],
  ["tu-hoc", "Bảo Lâm", "8A", "penguin", 66, "Hay thế. Mình để máy ngoài phòng khách thì đỡ hẳn.", { "💡": 3 }],
  ["go-bai", "Thu Giang", "8A", "rabbit", 180, "Bài hình hôm nay mình kẹt ở chỗ chứng minh hai tam giác bằng nhau. Mình đã có một cạnh chung rồi."],
  ["go-bai", "Nhật Minh", "8A", "fox", 174, "Bạn thử tìm hai góc ở hai đầu cạnh chung xem. Nếu hai góc đó bằng nhau thì đủ rồi.", { "💡": 2 }, "Thu Giang"],
  ["go-bai", "Thu Giang", "8A", "rabbit", 168, "À ra rồi, góc so le trong. Cảm ơn bạn!", { "❤️": 2 }],
  ["meo-hoc", "Hà My", "8A", "axolotl", 1500, "Trước khi học mình ghi ra giấy ba việc, làm xong thì gạch. Nhìn ba vạch gạch vui lắm.", { "👍": 5 }],
  ["toan", "Yến Nhi", "8A", "panda", 320, "Có ai nhớ cách nhẩm bình phương của số có tận cùng là 5 không?"],
  ["toan", "Hoàng Phúc", "8A", "dragon", 311, "Lấy chữ số hàng chục nhân với số liền sau nó, rồi viết thêm 25. Ví dụ 35: 3 nhân 4 là 12, nên bằng 1225.", { "💡": 4, "👍": 1 }, "Yến Nhi"],
  ["tieng-anh", "Anh Thư", "8A", "owl", 420, "Hôm nay mình viết mười câu về một ngày của mình. Khó nhất là từ “bánh cuốn”."],
  ["doc-sach", "Tường Linh", "8A", "cat", 600, "Mình đang đọc Đất rừng phương Nam, đoạn đi lấy mật ong hay lắm.", { "❤️": 3 }],
];

/** Who else is there. */
export const SAMPLE_PEOPLE: StudentPresence[] = [
  { clientId: "mau-ban-Khánh Chi", alias: "Khánh Chi", className: "8A", buddy: "cat", status: "focusing", channelId: "tu-hoc" },
  { clientId: "mau-ban-Bảo Lâm", alias: "Bảo Lâm", className: "8A", buddy: "penguin", status: "focusing", channelId: "tu-hoc" },
  { clientId: "mau-ban-Thu Giang", alias: "Thu Giang", className: "8A", buddy: "rabbit", status: "solving", channelId: "go-bai" },
];

export function roomTalk(now: number): Record<string, DiscordMessage[]> {
  const rooms = createInitialMessages();
  for (const [i, [room, alias, className, buddy, minutesAgo, body, liked = {}, answers]] of LINES.entries()) {
    const asked = answers ? rooms[room].filter((one) => one.alias === answers).at(-1) : undefined;
    rooms[room].push({
      id: `mau-tin-${i + 1}`,
      channelId: room,
      authorId: `mau-ban-${alias}`,
      alias,
      className,
      buddy,
      body,
      createdAt: new Date(now - minutesAgo * 60_000).toISOString(),
      pinned: false,
      replyTo: asked ? { id: asked.id, alias: asked.alias, excerpt: asked.body.slice(0, 90) } : null,
      reactions: Object.fromEntries(Object.entries(liked).map(([sign, times]) => [sign, Array.from({ length: times }, (_, n) => `mau-ban-${n}`)])),
      moderation: { engine: "rules", category: "safe", label: "Đã kiểm duyệt" },
    });
  }
  return rooms;
}
