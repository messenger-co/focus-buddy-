import {
  BookOpen,
  Box as BoxIcon,
  Clock3,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Headphones,
  Heart,
  Home,
  Layers,
  Leaf,
  MessagesSquare,
  Palette,
  Presentation,
  Puzzle,
  QrCode,
  ScrollText,
  Smartphone,
  Timer,
  TrendingUp,
  Users,
} from "lucide-react";
import { LETTER_PATH, NIGHT_FEED_PATH, URGE_SOS_PATH } from "../feed/paths";
import { BETA_FEATURES, type BetaFlags } from "../foundation/beta";
import { CLASS_SCAN_PATH } from "../research/paths";
import { TEACHER_PATH } from "../teacher/teacher";
import type { NavEntry, NavItem } from "../foundation/TopNav";

export type Page = NavItem & {
  /** Label where room is short: the desktop bar and the phone tabs. */
  short?: string;
  /** The solution whose colour marks this page. */
  tone?: "detox" | "trace" | "golden" | "family";
};

const PAGES: Page[] = [
  { to: "/", icon: Home, label: "Trang chủ", hint: "Hôm nay em nên làm gì" },
  {
    to: "/tap-trung-vang",
    icon: Timer,
    label: "20 phút tập trung vàng",
    short: "20 phút vàng",
    hint: "Học trên giấy, điện thoại úp xuống",
    tone: "golden",
    featured: true,
  },
  {
    to: "/popcorn-detox",
    icon: Leaf,
    label: "Popcorn Brain Detox",
    hint: "24 giờ không lướt vô thức, đọc sâu mỗi tuần",
    tone: "detox",
  },
  {
    to: "/thu-thach",
    icon: Puzzle,
    label: "20 phút thử thách",
    hint: "Giải một tình huống thật trong 20 phút",
    tone: "golden",
  },
  {
    to: "/ba-nha-dong-hanh",
    icon: Users,
    label: "Ba nhà đồng hành",
    hint: "Quy tắc và cam kết cùng bố mẹ, thầy cô",
    tone: "family",
  },
  {
    to: "/nghien-cuu",
    icon: ScrollText,
    label: "Hồ sơ nghiên cứu",
    short: "Hồ sơ",
    hint: "Khảo sát, tự chấm 5 tiêu chí, nhật ký 7 ngày",
    tone: "trace",
  },
  {
    to: NIGHT_FEED_PATH,
    icon: Smartphone,
    label: "Một đêm làm bảng tin",
    hint: "Vì sao mình cứ lướt mãi? Thử trong 2 phút",
    tone: "detox",
  },
  { to: "/hanh-trinh", icon: TrendingUp, label: "Tiến trình", hint: "Em đã đi được tới đâu", tone: "trace" },
  {
    to: "/thao-luan",
    icon: MessagesSquare,
    label: "Phòng thảo luận",
    short: "Thảo luận",
    hint: "Nói chuyện với bạn học, có kiểm duyệt",
  },
  {
    to: "/gioi-thieu-du-an",
    icon: Presentation,
    label: "Giới thiệu dự án",
    short: "Dự án",
    hint: "Đề tài, kết quả và hình ảnh ở trường",
  },
  {
    to: TEACHER_PATH,
    icon: GraduationCap,
    label: "Góc thầy cô",
    hint: "Mỗi lớp một quyển sổ riêng",
  },
  {
    to: CLASS_SCAN_PATH,
    icon: QrCode,
    label: "Nhận kết quả của lớp",
    hint: "Quét mã trên máy của từng em",
    tone: "trace",
  },
  // Beta pages: reachable only when switched on in Settings.
  { to: "/tap-trung", icon: Clock3, label: "Giờ tập trung", hint: "Đồng hồ tập trung và âm thanh nền" },
  { to: "/tro-choi", icon: Gamepad2, label: "Trò chơi tập trung", hint: "Trò chơi ngắn rèn chú ý" },
  { to: "/am-nhac", icon: Headphones, label: "Góc âm nhạc", hint: "Nhạc nền cho giờ học" },
  { to: "/nhiem-vu", icon: BookOpen, label: "Nhiệm vụ học tập", hint: "Nhiệm vụ và bài luyện mỗi ngày" },
  { to: "/ban-dong-hanh", icon: Heart, label: "Bạn đồng hành", hint: "Chăm sóc người bạn nhỏ của em" },
  { to: "/the-gioi-3d", icon: BoxIcon, label: "Phòng học 3D", hint: "Không gian học tập 3D" },
  { to: "/giao-dien", icon: Palette, label: "Xưởng giao diện", hint: "Màu sắc, hình nền và bố cục" },
];

export const page = (to: string): Page => PAGES.find((item) => item.to === to)!;

/** Tab titles for pages that are linked from other pages rather than from the navigation. */
const OFF_NAV_TITLES: Record<string, string> = {
  [URGE_SOS_PATH]: "90 giây với cơn muốn lướt",
  [LETTER_PATH]: "Thư gửi em của 7 tuần sau",
};

/** The name of the page at a path, sub-pages included. */
export function pageTitle(pathname: string): string {
  return (
    OFF_NAV_TITLES[pathname] ??
    (PAGES.find((item) => item.to === pathname) ?? PAGES.find((item) => item.to !== "/" && pathname.startsWith(item.to + "/")))?.label ??
    "Trang chủ"
  );
}

const betaPages = (beta: BetaFlags) => BETA_FEATURES.filter((f) => f.route && beta[f.id]).map((f) => page(f.route!));

/**
 * The bar at the top of wide screens. The project comes first (it is also the
 * page the site opens on), then the student's own pages, the other solutions
 * in one menu, and the discussion room. Beta pages get a menu of their own,
 * only when one is switched on in Settings.
 */
export function navEntriesFor(beta: BetaFlags): NavEntry[] {
  const extra = betaPages(beta);
  const bar = (to: string) => ({ ...page(to), label: page(to).short ?? page(to).label });
  return [
    bar("/gioi-thieu-du-an"),
    bar("/"),
    bar("/tap-trung-vang"),
    {
      id: "solutions",
      icon: Layers,
      label: "Giải pháp",
      pictures: true,
      items: ["/popcorn-detox", "/thu-thach", "/ba-nha-dong-hanh", NIGHT_FEED_PATH].map(page),
    },
    bar("/nghien-cuu"),
    bar("/hanh-trinh"),
    bar("/thao-luan"),
    ...(extra.length ? [{ id: "beta", icon: FlaskConical, label: "Tính năng beta", items: extra }] : []),
  ];
}

/** Every page, grouped by what the student wants to do: the menu and the footer. Pages for teachers are left out for a student. */
export function menuSections(beta: BetaFlags, student = false): { title: string; pages: Page[] }[] {
  const extra = betaPages(beta);
  return [
    { title: "Bắt đầu", pages: ["/", "/tap-trung-vang", NIGHT_FEED_PATH].map(page) },
    { title: "Bốn giải pháp", pages: ["/popcorn-detox", "/nghien-cuu", "/thu-thach", "/ba-nha-dong-hanh"].map(page) },
    { title: "Theo dõi và trao đổi", pages: ["/hanh-trinh", "/thao-luan"].map(page) },
    { title: "Về đề tài", pages: ["/gioi-thieu-du-an"].map(page) },
    ...(student ? [] : [{ title: "Dành cho thầy cô", pages: [TEACHER_PATH, CLASS_SCAN_PATH].map(page) }]),
    ...(extra.length ? [{ title: "Tính năng beta", pages: extra }] : []),
  ];
}

/** The five places at the bottom of a phone, the 20 minutes in the middle. */
export const TAB_PAGES: readonly { to: string; label: string }[] = [
  { to: "/gioi-thieu-du-an", label: "Dự án" },
  { to: "/", label: "Trang chủ" },
  { to: "/tap-trung-vang", label: "20 phút" },
  { to: "/hanh-trinh", label: "Tiến trình" },
  { to: "/thao-luan", label: "Thảo luận" },
];
