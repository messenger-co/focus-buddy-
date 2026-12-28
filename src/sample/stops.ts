import { CLASS_SCAN_PATH } from "../research/paths";
import { CLASSES, type SampleRole } from "./role";

/** One stop of the look round: a page, what it shows, and what is worth pressing there. */
export type Stop = {
  /** Whose screen it is on; left out for a page that is the same for both. */
  role?: SampleRole;
  to: string;
  title: string;
  say: string;
  press?: string;
};

/** About three minutes from the first to the last. The last one leaves the made-up data and shows the study's own results. */
export const STOPS: readonly Stop[] = [
  {
    role: "student",
    to: "/",
    title: "Trang chủ của học sinh",
    say: "Đây là máy của Minh Anh, lớp 8A, sau bảy tuần. Thư của cô mở ngay khi em vào. Bên dưới có năm thẻ của hôm nay và một việc nên làm tiếp.",
    press: "Lật thử một thẻ của hôm nay.",
  },
  {
    role: "student",
    to: "/tap-trung-vang",
    title: "20 phút làm trên giấy",
    say: "Em chọn một trong 100 việc, bấm giờ rồi úp máy xuống. Thoát toàn màn hình trước khi hết giờ thì phiên không được tính.",
    press: "Chọn một thẻ, bấm bắt đầu, rồi bấm “Tua tới 10 giây cuối” để xem lúc hết giờ.",
  },
  {
    role: "student",
    to: "/cua-bi-mat",
    title: "Bảy cánh cửa",
    say: "Trọn 20 phút thì được một chìa khóa. Sau mỗi cửa là một thí nghiệm ngắn về sự chú ý.",
    press: "Mở một cửa còn khóa.",
  },
  {
    role: "student",
    to: "/vu-an",
    title: "Câu chuyện bảy tập",
    say: "Mỗi tập là một câu đố giải trên giấy. Đủ 20 phút thì tập sau mở, nên hôm sau em muốn quay lại.",
    press: "Mở tập 2 để xem lời giải.",
  },
  {
    role: "student",
    to: "/hanh-trinh",
    title: "Tiến trình bảy tuần",
    say: "Số lần xao nhãng, số sao tự chấm và khảo sát trước, sau. Tất cả do em tự ghi, trang không chấm điểm em.",
  },
  {
    role: "student",
    to: "/nghien-cuu",
    title: "Hồ sơ nghiên cứu",
    say: "Em chỉ tham gia khi bố mẹ đã ký phiếu. Dữ liệu nằm trên máy của em và tới tay cô bằng một mã QR không có tên.",
    press: "Bấm “Mã QR cho thầy cô quét”.",
  },
  {
    role: "teacher",
    to: `/thay-co?lop=${CLASSES[0].id}&xem=bai-lam#so-lop`,
    title: "Bài làm của cả lớp",
    say: "Sang máy của cô Hà. Cô thấy ảnh bài các em gửi, mở từng ảnh rồi viết thư cho riêng em ấy.",
    press: "Mở một ảnh.",
  },
  {
    role: "teacher",
    to: `/thay-co?lop=${CLASSES[0].id}&xem=cung-ngoi#so-lop`,
    title: "Cả lớp cùng ngồi",
    say: "Mỗi phiên trọn 20 phút của một em thắp thêm đèn trong bức tranh của lớp. Cô thấy ngay ai đang ngồi, và chiếu tranh lên bảng.",
    press: "Bấm “Chiếu lên bảng”.",
  },
  {
    role: "teacher",
    to: `${CLASS_SCAN_PATH}?lop=${CLASSES[0].id}`,
    title: "Kết quả của lớp",
    say: "14 em đã đưa mã. Trang so sánh cả lớp trước và sau bảy tuần, không hiện tên em nào.",
  },
  {
    to: "/gioi-thieu-du-an#ket-qua",
    title: "Số liệu thật của đề tài",
    say: "Phần này không còn là dữ liệu mẫu. Đây là kết quả khảo sát học sinh trong báo cáo, kèm những hạn chế của nghiên cứu.",
  },
];

const pathOf = (address: string) => address.replace(/[?#].*$/, "");
/** Which page of the register is open, where one address holds several. */
const leafOf = (address: string) => /[?&]xem=([a-z-]+)/.exec(address)?.[1];

/** The stop at a page the visitor has found alone, or -1. */
export const stopAt = (path: string, role: SampleRole): number => {
  const here = STOPS.flatMap((one, i) => (pathOf(one.to) === pathOf(path) && (one.role ?? role) === role ? [i] : []));
  return here.find((i) => leafOf(STOPS[i].to) === leafOf(path)) ?? here[0] ?? -1;
};

/** Kept with the tab: which stop the visitor stands at, and whether they have put the guide away. */
const KEY = "focus-buddy-sample-stop";
export type Standing = { at: number; open: boolean };
export function readStanding(): Standing {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<Standing> | null;
    const at = Number.isInteger(kept?.at) ? Math.min(STOPS.length - 1, Math.max(0, kept!.at!)) : 0;
    return { at, open: kept?.open !== false };
  } catch {
    return { at: 0, open: true };
  }
}
export function keepStanding(standing: Standing | null): void {
  if (standing) sessionStorage.setItem(KEY, JSON.stringify(standing));
  else sessionStorage.removeItem(KEY);
}
