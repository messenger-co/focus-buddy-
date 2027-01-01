import { lazyPage, type LazyPage } from "./foundation/lazyPage";
import { LETTER_PATH, NIGHT_FEED_PATH, URGE_SOS_PATH } from "./feed/paths";
import { CARE_PATH } from "./care/care";
import { CASE_PATH } from "./case/path";
import { DOORS_PATH } from "./doors/doors";
import { FAMILY_GOLDEN_PATH, GOLDEN_TASK_PATH } from "./golden/prefix";
import { CLASS_SCAN_PATH } from "./research/paths";
import { BOARD_PATH } from "./streak/paths";
import { TEACHER_PATH } from "./teacher/teacher";

/*
 * Every page is a download of its own, so that a first visit brings only the
 * page it opens. The others follow while the browser rests, or when a finger
 * goes for their link.
 */
export const ResearchHome = lazyPage(() => import("./research/ResearchHome"));
export const ProjectPage = lazyPage(() => import("./project/ProjectPage"));
export const FocusPage = lazyPage(() => import("./focus3/FocusPage"));
export const GoldenHub = lazyPage(() => import("./golden/GoldenHub"));
export const GoldenFocus = lazyPage(() => import("./golden/GoldenFocus"));
export const DetoxPage = lazyPage(() => import("./campaign/DetoxPage"));
export const Challenges = lazyPage(() => import("./challenges/Challenges"));
export const FamilyPage = lazyPage(() => import("./family/FamilyPage"));
export const FamilyGoldenPage = lazyPage(() => import("./family/FamilyGoldenPage"));
export const ResearchPage = lazyPage(() => import("./research/ResearchPage"));
export const ClassScanPage = lazyPage(() => import("./research/ClassScanPage"));
export const ProgressReflection = lazyPage(() => import("./research/ProgressReflection"));
export const Discussion = lazyPage(() => import("./discussion/Discussion"));
export const UrgeSOS = lazyPage(() => import("./feed/UrgeSOS"));
export const LetterPage = lazyPage(() => import("./feed/LetterPage"));
export const NightFeed = lazyPage(() => import("./feed/NightFeed"));
export const TeacherPage = lazyPage(() => import("./teacher/TeacherPage"));
export const BoardPage = lazyPage(() => import("./streak/BoardPage"));
export const DoorsPage = lazyPage(() => import("./doors/DoorsPage"));
export const CasePage = lazyPage(() => import("./case/CasePage"));
export const CarePage = lazyPage(() => import("./care/CarePage"));
export const ManagePage = lazyPage(() => import("./site/ManagePage"));

/** What opens over a page. */
export const Assistant = lazyPage(() => import("./ai3/Assistant"));
export const SettingsPanel = lazyPage(() => import("./shell/SettingsPanel"));
export const FloatingBuddy = lazyPage(() => import("./buddy2/FloatingBuddy"));
export const LetterPop = lazyPage(() => import("./streak/LetterPop"));
export const ManagerCard = lazyPage(() => import("./site/ManagerCard"));
export const Tour = lazyPage(() => import("./tour/Tour"));
/** For judges and visitors: the site with made-up data. */
export const SampleBar = lazyPage(() => import("./sample/SampleBar"));
export const SampleDoor = lazyPage(() => import("./sample/SampleDoor"));

/** Beta features, off unless switched on in Settings. */
export const GamifiedHome = lazyPage(() => import("./home/GamifiedHome"));
export const ProgressExtras = lazyPage(() => import("./home/ProgressExtras"));
export const MissionsPage = lazyPage(() => import("./home/MissionsPage"));
export const BuddyStudio = lazyPage(() => import("./components/BuddyStudio"));
export const Games = lazyPage(() => import("./games/Games"));
export const Music = lazyPage(() => import("./music/Music"));
export const ThemeStudio = lazyPage(() => import("./foundation/ThemeStudio"));
export const World = lazyPage(() => import("./world3/World"));
/** Hidden developer voice lab: dev builds, or after localStorage "focus-buddy-dev" = "1". */
export const VoiceLab = lazyPage(() => import("./buddy2/VoiceLab"));

/** The code behind each address, the likeliest next page first. */
const CODE: Record<string, LazyPage[]> = {
  "/": [ResearchHome],
  "/tap-trung-vang": [FocusPage, GoldenHub],
  "/gioi-thieu-du-an": [ProjectPage],
  "/popcorn-detox": [DetoxPage],
  "/nghien-cuu": [ResearchPage],
  "/thu-thach": [Challenges],
  "/ba-nha-dong-hanh": [FamilyPage],
  "/hanh-trinh": [ProgressReflection],
  [BOARD_PATH]: [BoardPage],
  "/thao-luan": [Discussion],
  [GOLDEN_TASK_PATH]: [GoldenFocus],
  [URGE_SOS_PATH]: [UrgeSOS],
  [LETTER_PATH]: [LetterPage],
  [NIGHT_FEED_PATH]: [NightFeed],
  [FAMILY_GOLDEN_PATH]: [FamilyGoldenPage],
  [CLASS_SCAN_PATH]: [ClassScanPage],
  [TEACHER_PATH]: [TeacherPage],
  [DOORS_PATH]: [DoorsPage],
  [CASE_PATH]: [CasePage],
  [CARE_PATH]: [CarePage],
};

/** Brings the code of the page at an address here. Says no more if that fails: opening the page tries again. */
export const fetchPage = (path: string): Promise<unknown> =>
  Promise.allSettled((CODE[path] ?? []).map((page) => page.fetch()));

/** Every page of the study, one after the other, for the browser's idle moments. */
export const STUDY_PATHS: readonly string[] = Object.keys(CODE);
