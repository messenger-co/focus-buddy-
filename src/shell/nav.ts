import {
  Bell,
  BookOpen,
  Box as BoxIcon,
  Clock3,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Headphones,
  KeyRound,
  Heart,
  HeartPulse,
  Home,
  Layers,
  Leaf,
  MessagesSquare,
  Palette,
  Presentation,
  Puzzle,
  QrCode,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Timer,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { LETTER_PATH, NIGHT_FEED_PATH, URGE_SOS_PATH } from "../feed/paths";
import { BETA_FEATURES, type BetaFlags } from "../foundation/beta";
import { CARE_PATH } from "../care/care";
import { CASE_PATH } from "../case/path";
import { DOORS_PATH } from "../doors/doors";
import { CLASS_SCAN_PATH } from "../research/paths";
import { MANAGE_PATH } from "../site/line";
import { BOARD_PATH } from "../streak/paths";
import { TEACHER_PATH } from "../teacher/teacher";
import type { NavEntry, NavItem } from "../foundation/TopNav";
import { FAMILY_GOLDEN_PATH, GOLDEN_TASK_PATH } from "../golden/prefix";

export type Page = NavItem & {
  /** Label where room is short: the desktop bar and the phone tabs. */
  short?: string;
  /** The solution whose colour marks this page. */
  tone?: "detox" | "trace" | "golden" | "family";
};

const PAGES: Page[] = [
  { to: MANAGE_PATH, icon: ShieldCheck, label: "Quản lý trang", hint: "Ai đang ở đây, nhắn cả trang, mời, xếp lớp" },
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
    to: BOARD_PATH,
    icon: Trophy,
    label: "Bảng xếp hạng",
    short: "Xếp hạng",
    hint: "Ai vào trang nhiều ngày liền nhất",
    tone: "golden",
  },
  {
    to: CARE_PATH,
    icon: HeartPulse,
    label: "Chăm Buddy",
    hint: "Mỗi phiên 20 phút cho một lượt chăm",
    tone: "golden",
  },
  {
    to: CASE_PATH,
    icon: Bell,
    label: "Quả chuông không người kéo",
    hint: "Câu chuyện bảy tập, giải trên giấy",
    tone: "golden",
  },
  {
    to: DOORS_PATH,
    icon: KeyRound,
    label: "Bảy cánh cửa",
    hint: "Phép thử một phút, giấu trong các hình vẽ",
    tone: "golden",
  },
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
    hint: "Các lớp, mã lớp và thư gửi học sinh",
  },
  {
    to: CLASS_SCAN_PATH,
    icon: QrCode,
    label: "Nhận kết quả của lớp",
    short: "Kết quả lớp",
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

/** Whose pages are shown. A guest gets those of a student; a visitor is somebody on a site without accounts. */
export type Who = "student" | "teacher" | "visitor";

/** Pages that hold one student's own record, with the QR code they hand in. A teacher has none and may not make one. */
export const STUDENT_ONLY: readonly string[] = ["/nghien-cuu", "/hanh-trinh", CARE_PATH];
/** Pages written for students that a teacher may look at: what they say is not meant for the teacher. */
export const FOR_STUDENTS: readonly string[] = [
  "/popcorn-detox",
  "/thu-thach",
  "/ba-nha-dong-hanh",
  GOLDEN_TASK_PATH,
  FAMILY_GOLDEN_PATH,
  NIGHT_FEED_PATH,
  URGE_SOS_PATH,
  LETTER_PATH,
];

const betaPages = (beta: BetaFlags) => BETA_FEATURES.filter((f) => f.route && beta[f.id]).map((f) => page(f.route!));

/**
 * The bar at the top of wide screens. The project comes first (it is also the
 * page the site opens on), then the student's own pages, the other solutions
 * in one menu, and the discussion room. Beta pages get a menu of their own,
 * only when one is switched on in Settings. A teacher finds the classes where
 * a student has their own pages.
 */
export function navEntriesFor(beta: BetaFlags, who: Who = "visitor"): NavEntry[] {
  const extra = betaPages(beta);
  const bar = (to: string) => ({ ...page(to), label: page(to).short ?? page(to).label });
  const teacher = who === "teacher";
  return [
    bar("/gioi-thieu-du-an"),
    ...(teacher ? [bar(TEACHER_PATH), bar(CLASS_SCAN_PATH)] : [bar("/")]),
    bar("/tap-trung-vang"),
    {
      id: "solutions",
      icon: Layers,
      label: "Giải pháp",
      pictures: true,
      items: ["/popcorn-detox", "/thu-thach", "/ba-nha-dong-hanh", NIGHT_FEED_PATH].map(page),
    },
    ...(teacher ? [] : [bar("/nghien-cuu"), bar("/hanh-trinh")]),
    bar(BOARD_PATH),
    bar("/thao-luan"),
    ...(extra.length ? [{ id: "beta", icon: FlaskConical, label: "Tính năng beta", items: extra }] : []),
  ];
}

/** Every page, grouped by what one wants to do: the menu and the footer. A student and a teacher each get only what is theirs. */
export function menuSections(beta: BetaFlags, who: Who = "visitor", manager = false): { title: string; pages: Page[] }[] {
  const extra = betaPages(beta);
  const trial = extra.length ? [{ title: "Tính năng beta", pages: extra }] : [];
  const care = manager ? [{ title: "Dành cho người quản lý", pages: [page(MANAGE_PATH)] }] : [];
  if (who === "teacher")
    return [
      ...care,
      { title: "Dành cho thầy cô", pages: [TEACHER_PATH, CLASS_SCAN_PATH, BOARD_PATH].map(page) },
      { title: "Trang của học sinh", pages: ["/tap-trung-vang", CASE_PATH, DOORS_PATH, "/popcorn-detox", "/thu-thach", "/ba-nha-dong-hanh", NIGHT_FEED_PATH].map(page) },
      { title: "Trao đổi và đề tài", pages: ["/thao-luan", "/gioi-thieu-du-an"].map(page) },
      ...trial,
    ];
  return [
    ...care,
    { title: "Bắt đầu", pages: ["/", "/tap-trung-vang", CARE_PATH, CASE_PATH, DOORS_PATH, NIGHT_FEED_PATH].map(page) },
    { title: "Bốn giải pháp", pages: ["/popcorn-detox", "/nghien-cuu", "/thu-thach", "/ba-nha-dong-hanh"].map(page) },
    { title: "Theo dõi và trao đổi", pages: ["/hanh-trinh", BOARD_PATH, "/thao-luan"].map(page) },
    { title: "Về đề tài", pages: ["/gioi-thieu-du-an"].map(page) },
    ...(who === "student" ? [] : [{ title: "Dành cho thầy cô", pages: [TEACHER_PATH, CLASS_SCAN_PATH].map(page) }]),
    ...trial,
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
export const TEACHER_TABS: readonly { to: string; label: string }[] = [
  { to: "/gioi-thieu-du-an", label: "Dự án" },
  { to: TEACHER_PATH, label: "Thầy cô" },
  { to: "/tap-trung-vang", label: "20 phút" },
  { to: BOARD_PATH, label: "Xếp hạng" },
  { to: "/thao-luan", label: "Thảo luận" },
];
