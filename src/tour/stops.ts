/** One place the light can stop at: where it is, and what Buddy says about it. */
export type Place = {
  at: string;
  title: string;
  text: string;
  /** Room between the thing and the edge of the light, and how round the light is. */
  room: number;
  round: number;
  /** Extra light above the thing, for something that sticks out of it. */
  up?: number;
  /** Stands still while the page scrolls (the bars and Buddy). */
  still?: boolean;
  /** Buddy himself: he walks into the light. */
  self?: boolean;
  /** The lit thing can be tried on the spot. Pressing any other lit thing goes there and ends the walk. */
  live?: boolean;
};

/** A stop can look different on a phone: the first of its places that is on the screen counts. */
export type Stop = readonly Place[];

export const stopsFor = (buddy: string): Stop[] => [
  [
    {
      at: "[data-tour='start']",
      title: "Bắt đầu ở nút vàng này",
      text: "Em chọn một việc làm trên giấy, app đếm giúp em 20 phút. Chỉ cần nhớ nút này là dùng được rồi.",
      room: 9,
      round: 999,
    },
  ],
  [
    {
      at: "[data-tour='how']",
      title: "Một phiên có năm bước",
      text: "Bấm thử từng bước để xem trước em sẽ làm gì.",
      room: 14,
      round: 36,
      live: true,
    },
  ],
  [
    {
      at: "[data-tour='ways']",
      title: "Bốn giải pháp của đề tài",
      text: "Mỗi ô mở một trang riêng. Em thích ô nào thì mở ô đó trước.",
      room: 12,
      round: 38,
    },
  ],
  [
    {
      at: "[data-tour='needs']",
      title: "Ba lối đi nhanh khi em cần",
      text: "Đang muốn lướt điện thoại, gặp bài khó, hay muốn viết thư cho mình của 7 tuần sau.",
      room: 12,
      round: 38,
    },
  ],
  [
    {
      at: ".sh-head nav",
      title: "Các trang khác nằm ở thanh này",
      text: "Tiến trình cho em thấy mình thay đổi ra sao. Thảo luận là chỗ hỏi bài cùng các bạn.",
      room: 7,
      round: 30,
      still: true,
    },
    {
      at: ".sh-tabs",
      title: "Thanh này luôn ở dưới cùng",
      text: "Có 20 phút, Tiến trình và Thảo luận. Các trang còn lại nằm trong nút ba gạch ở góc trên.",
      room: 0,
      round: 26,
      up: 20,
      still: true,
    },
  ],
  [
    {
      at: ".b2-root:not(.is-peeking)",
      title: `Còn mình là ${buddy}`,
      text: "Bí chỗ nào, em bấm vào mình, hoặc bấm “Hỏi trợ lý” ở góc trên.",
      room: 16,
      round: 999,
      still: true,
      self: true,
    },
    {
      at: ".sh-ask",
      title: "Cần giúp thì bấm vào đây",
      text: `Trợ lý chia nhỏ bài khó cùng em. ${buddy} cũng luôn ở mép màn hình, em bấm vào là ra.`,
      room: 8,
      round: 999,
      still: true,
    },
  ],
];

/** Something with a size: a bar that this width does not show has none. */
const shown = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** Where this stop is on the page as it stands now, or null when the page does not have it. */
export function placeOf(stop: Stop): { place: Place; thing: HTMLElement } | null {
  for (const place of stop) {
    const thing = [...document.querySelectorAll<HTMLElement>(place.at)].find(shown);
    if (thing) return { place, thing };
  }
  return null;
}
