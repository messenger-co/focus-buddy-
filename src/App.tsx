import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Cloud,
  Droplets,
  Eye,
  RefreshCw,
  Flame,
  Heart,
  Keyboard,
  ALargeSmall,
  SunMoon,
  Waves,
  Leaf,
  LoaderCircle,
  Minus,
  Moon,
  Play,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Target,
  TrendingUp,
  Wind,
  X,
  ShieldCheck,
} from "lucide-react";
import { Fold } from "./ui/Fold";
import { Segmented } from "./ui/Segmented";
import NameLabel from "./shell/NameLabel";
import "./ui/sheet.css";
import PageLoading from "./ui/PageLoading";
import { flipPalette, usePageTurn, usePops, useStage } from "./ui/stage";
import {
  readFocusSettings,
  selectedPlan,
  useFocusSettings,
} from "./focus3/settings";
import { playChime } from "./focus3/useAmbience";
import { notifyTimeUp } from "./focus3/alerts";
import {
  clockText,
  elapsedMs,
  faceMs,
  isPresetActive,
  latestBreak,
  MINUTE,
  plannedMs,
  presetPatchForMinutes,
  QUICK_DURATIONS,
  studyWeek,
  studyReward,
  tabTitleForFocus,
  type FocusPlan,
} from "./focus3/model";
import { useBuddy, vietnamDay } from "./state";
import {
  COMPANIONS,
  DAILY_HABITS,
  DAILY_QUOTES,
  EXERCISES,
  type CompanionKind,
  type CompanionColor,
  type HabitIcon,
  type Mood,
} from "./data";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { DURATION, ms, useExitPresence } from "./foundation/motionTokens";
import { isDarkTheme, palette, type ThemeId } from "./foundation/themes";
import { updateAppearance, useAppearance } from "./foundation/appearance";
import { useAutoReveal } from "./foundation/autoReveal";
import { usePointerFx } from "./foundation/pointerFx";
import {
  dailySpotlight,
  firstStepHint,
  studyHeatmap,
  timeOfDayContext,
} from "./foundation/engagement";
import { displayName, greeting, locale } from "./foundation/language";
import Boundary from "./foundation/Boundary";
import StudyNook from "./foundation/StudyNook";
import LocalBackup from "./foundation/LocalBackup";
import SiteStatus from "./foundation/SiteStatus";
import CampaignShowcase, {
  CampaignFigureCard,
  TopCampaignBanner,
} from "./foundation/CampaignShowcase";
import RecommendationsSection from "./foundation/RecommendationsSection";
import SiteFooter from "./shell/SiteFooter";
import SiteHeader from "./shell/SiteHeader";
import SiteMenu from "./shell/SiteMenu";
import TabBar from "./shell/TabBar";
import { NotFound } from "./shell/LostPage";
import { menuSections, navEntriesFor, pageTitle } from "./shell/nav";
import { isTour, TOUR_EXIT_MS } from "./tour/path";
import "./shell/shell.css";
import GoldenHomeFeature from "./golden/GoldenHomeFeature";
import GoldenWays from "./golden/GoldenWays";
import { FAMILY_GOLDEN_PATH, GOLDEN_PREFIX, GOLDEN_TASK_PATH, isPaperTask } from "./golden/prefix";
import { CLASS_SCAN_PATH } from "./research/paths";
import { LETTER_PATH, URGE_SOS_PATH } from "./feed/paths";
import BedtimeNudge from "./feed/BedtimeNudge";
import { SELF_TIMED_CAP_MINUTES } from "./golden/supports";
import { startAppTimeCounter } from "./foundation/appTime";
import { GOLDEN_FLOW_EVENT, readFlow } from "./golden/flow";
import type { StudyRecommendation } from "./foundation/recommendations";
import { checkSupabaseConnection, cloudCheckText, type CloudCheck } from "./cloudHealth";
import "./cloudHealth.css";
import { useBeta, type BetaFlags } from "./foundation/beta";
import { BetaGate, BetaSettings } from "./foundation/BetaControls";
import ResearchHome from "./research/ResearchHome";
// Kept out of the first download: the chat and the focus timer load on demand,
// so phones open faster.
const Assistant = lazy(() => import("./ai3/Assistant"));
const FocusPage = lazy(() => import("./focus3/FocusPage"));
const FloatingBuddy = lazy(() => import("./buddy2/FloatingBuddy"));
const Tour = lazy(() => import("./tour/Tour"));
const ThemeStudio = lazy(() => import("./foundation/ThemeStudio"));
const World = lazy(() => import("./world3/World"));
const ProgressReflection = lazy(() => import("./research/ProgressReflection"));
const GoldenHub = lazy(() => import("./golden/GoldenHub"));
const Games = lazy(() => import("./games/Games"));
const Music = lazy(() => import("./music/Music"));
const Challenges = lazy(() => import("./challenges/Challenges"));
const Discussion = lazy(() => import("./discussion/Discussion"));
const BuddyStudio = lazy(() => import("./components/BuddyStudio"));
const Companion = lazy(() => import("./components/Companion"));
const ResearchPage = lazy(() => import("./research/ResearchPage"));
const GoldenFocus = lazy(() => import("./golden/GoldenFocus"));
const ProjectPage = lazy(() => import("./project/ProjectPage"));
const DetoxPage = lazy(() => import("./campaign/DetoxPage"));
const FamilyPage = lazy(() => import("./family/FamilyPage"));
const FamilyGoldenPage = lazy(() => import("./family/FamilyGoldenPage"));
const ClassScanPage = lazy(() => import("./research/ClassScanPage"));
const UrgeSOS = lazy(() => import("./feed/UrgeSOS"));
const LetterPage = lazy(() => import("./feed/LetterPage"));
// Hidden developer voice lab: dev builds, or after localStorage "focus-buddy-dev" = "1".
const VoiceLab = lazy(() => import("./buddy2/VoiceLab"));
/** The pages in the menu, fetched while the browser rests so that a page turn has something to turn to. */
const MENU_PAGES = [
  () => import("./golden/GoldenHub"),
  () => import("./project/ProjectPage"),
  () => import("./campaign/DetoxPage"),
  () => import("./research/ResearchPage"),
  () => import("./challenges/Challenges"),
  () => import("./family/FamilyPage"),
  () => import("./research/ProgressReflection"),
  () => import("./discussion/Discussion"),
];
function voiceLabEnabled(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    return localStorage.getItem("focus-buddy-dev") === "1";
  } catch {
    return false;
  }
}
type Buddy = ReturnType<typeof useBuddy>;
/** Pages that run edge to edge and set their own margins. */
const FULL_PAGES = new Set(["/gioi-thieu-du-an"]);
/** Pages that open on a night field, under the top bar. */
const NIGHT_PAGES = new Set(["/gioi-thieu-du-an"]);
const number = (n: number) => n.toLocaleString(locale);
const today = () => vietnamDay();
function useNow(ticking: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const id = setInterval(update, ticking ? 1000 : 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, [ticking]);
  return now;
}
function BuddyArt({
  buddy,
  sleepy = false,
  size = 250,
}: {
  buddy: Buddy;
  sleepy?: boolean;
  size?: number;
}) {
  return (
    <Suspense
      fallback={
        <div className="art-placeholder">
          <Sprout size={56} />
        </div>
      }
    >
      <Companion
        kind={buddy.progress.profile.companion as CompanionKind}
        color={buddy.progress.profile.color as CompanionColor}
        accessory={buddy.progress.profile.accessory}
        paused={buddy.progress.focus_sessions.some(
          (s) => s.status === "active",
        )}
        sleepy={sleepy}
        size={size}
      />
    </Suspense>
  );
}
function Modal({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab") {
        const nodes = ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, a[href], [tabindex="0"]',
        );
        if (!nodes?.length) return;
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="sheet-veil"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="sheet"
        data-talk={wide || undefined}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <header className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="sheet-x" aria-label="Đóng" onClick={close}>
            <X size={22} />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

function App() {
  const buddy = useBuddy();
  const beta = useBeta();
  const navEntries = useMemo(() => navEntriesFor(beta), [beta]);
  const appearance = useAppearance();
  const dark = isDarkTheme(buddy.progress.profile.theme);
  const lastLightTheme = useRef<ThemeId>("meadow");
  const lastDarkTheme = useRef<ThemeId>("charcoal");
  useEffect(() => {
    if (dark) lastDarkTheme.current = buddy.progress.profile.theme;
    else lastLightTheme.current = buddy.progress.profile.theme;
  }, [dark, buddy.progress.profile.theme]);
  useEffect(() => {
    document.documentElement.dataset.motion = appearance.motion;
    document.documentElement.dataset.palette = dark ? "dark" : "light";
    document.documentElement.dataset.fontScale = appearance.fontScale;
    document.documentElement.dataset.fontStyle = appearance.fontStyle;
  }, [appearance.motion, appearance.fontScale, appearance.fontStyle, dark]);
  const navigate = useNavigate();
  const routeView = useRef<HTMLDivElement>(null);
  const location = usePageTurn(useLocation(), routeView);
  const [menu, setMenu] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const lastPath = useRef(location.pathname);
  // Games and the 3D world run their own animation loops, so their pages skip the scroll reveal.
  const playRoute = /^\/(?:tro-choi\/[^/]+|the-gioi-3d|voice-lab)/.test(location.pathname);
  useAutoReveal(
    routeView,
    location.pathname,
    !playRoute && appearance.motion !== "off" && appearance.motion !== "minimal",
  );
  useStage(routeView, location.pathname);
  useEffect(() => {
    if (typeof window.requestIdleCallback !== "function") return;
    let waiting = 0;
    const fetchNext = (at: number) => {
      if (at < MENU_PAGES.length)
        waiting = window.requestIdleCallback(() => {
          // A page that cannot be fetched now is fetched again when it is opened.
          void MENU_PAGES[at]().then(() => fetchNext(at + 1), () => undefined);
        });
    };
    const start = window.setTimeout(() => fetchNext(0), 2500);
    return () => {
      window.clearTimeout(start);
      window.cancelIdleCallback(waiting);
    };
  }, []);
  usePops();
  usePointerFx(!playRoute && appearance.motion !== "off" && appearance.motion !== "minimal");
  const [settings, setSettings] = useState(false);
  const [chat, setChat] = useState(false);
  const [sleepy, setSleepy] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [goldenWorkStage, setGoldenWorkStage] = useState(
    () => readFlow().stage === "work",
  );
  useEffect(() => {
    const syncGolden = () => setGoldenWorkStage(readFlow().stage === "work");
    syncGolden();
    window.addEventListener(GOLDEN_FLOW_EVENT, syncGolden);
    window.addEventListener("storage", syncGolden);
    return () => {
      window.removeEventListener(GOLDEN_FLOW_EVENT, syncGolden);
      window.removeEventListener("storage", syncGolden);
    };
  }, [location.pathname]);
  const completed = useRef("");
  const active = buddy.progress.focus_sessions.find(
    (s) => s.status === "active",
  );
  const completedSessionsCount = buddy.progress.focus_sessions.filter(
    (s) => s.status === "completed",
  ).length;
  const cancelledSessionsCount = buddy.progress.focus_sessions.filter(
    (s) => s.status === "cancelled",
  ).length;
  const completedTasksCount = buddy.progress.completed_exercises.length;
  const goldenActive = Boolean(active?.task_id?.startsWith(GOLDEN_PREFIX));
  // Screen minutes for "giấy / màn hình", on this device only; a session on paper (a Golden
  // session, or a countdown with a paper mission) is paper time.
  const paperActive = isPaperTask(active?.task_id);
  const paperActiveRef = useRef(paperActive);
  useEffect(() => {
    paperActiveRef.current = paperActive;
  }, [paperActive]);
  useEffect(() => startAppTimeCounter(() => paperActiveRef.current), []);
  const buddySuppressed =
    goldenActive ||
    (location.pathname.startsWith("/tap-trung-vang") && goldenWorkStage);
  const rest = latestBreak(buddy.progress.focus_sessions);
  // Where the masthead clock leads: a golden session has its own page; other
  // sessions and breaks belong to the free timer, which is a beta page.
  const sessionPage = goldenActive
    ? GOLDEN_TASK_PATH
    : active || rest
      ? beta.focusTimer
        ? "/tap-trung"
        : "/tap-trung-vang"
      : null;
  const now = useNow(
    Boolean(
      (active && !active.paused_at) ||
      (rest && Date.parse(rest.break_ends_at!) > Date.now()),
    ),
  );
  const remaining = active ? faceMs(active, now) : 1200000;
  const restLeft = rest
    ? Math.max(0, Date.parse(rest.break_ends_at!) - now)
    : 0;
  const notifiedBreak = useRef("");
  useEffect(() => {
    if (!rest || restLeft > 0 || notifiedBreak.current === rest.id) return;
    notifiedBreak.current = rest.id;
    if (now - Date.parse(rest.break_ends_at!) < 60000) {
      setToast("Giờ nghỉ đã kết thúc. Bàn học đang chờ bạn.");
      const alerts = readFocusSettings();
      if (alerts.chime) playChime(alerts.volume);
      if (alerts.notify)
        notifyTimeUp(
          "Hết giờ nghỉ",
          "Bàn học đang chờ bạn. Mở Focus Buddy để bắt đầu phiên tiếp theo.",
        );
    }
  }, [rest?.id, restLeft]);
  const act = async (fn: () => Promise<unknown>, message?: string) => {
    setBusy(true);
    try {
      await fn();
      if (message) setToast(message);
    } catch (e) {
      setToast(
        e instanceof Error ? e.message : "Chưa thể hoàn tất. Bạn thử lại nhé.",
      );
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    const where = location.pathname + location.hash;
    if (lastPath.current === where) return;
    lastPath.current = where;
    setMenu(false);
    document.getElementById("main-content")?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
    // A link such as "/nghien-cuu#khao-sat" names a section. The page may still
    // be loading, so look for the target for up to a second, then scroll to it
    // (scroll-margin-top keeps it clear of the sticky header).
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    let frame = 0;
    let tries = 0;
    const find = () => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ block: "start" });
        return;
      }
      if (++tries < 60) frame = requestAnimationFrame(find);
    };
    frame = requestAnimationFrame(find);
    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);
  // The drawer and its backdrop stay mounted for their exit animation.
  const drawer = useExitPresence(menu, ms(DURATION.nav));
  // The look round the home page is open while the address says so.
  const tour = useExitPresence(isTour(location.pathname, location.search), TOUR_EXIT_MS);
  function dismissMenu() {
    setMenu(false);
    requestAnimationFrame(() =>
      menuTrigger.current?.focus({ preventScroll: true }),
    );
  }
  function openSettings() {
    setMenu(false);
    setSettings(true);
  }
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 6500);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (
      active &&
      !active.paused_at &&
      active.mode !== "stopwatch" &&
      remaining <= 0 &&
      completed.current !== active.id
    ) {
      completed.current = active.id;
      // Ring and notify from the app shell, so the alert works on any page.
      const alerts = readFocusSettings();
      if (alerts.chime) playChime(alerts.volume);
      if (alerts.notify)
        notifyTimeUp(
          "Hết giờ tập trung",
          "Bạn đã hoàn thành phiên học. Đến giờ nghỉ một chút rồi!",
        );
      void act(
        () => buddy.completeFocus(),
        // Points are part of the beta gamified home; say nothing about them otherwise.
        beta.gamifiedHome
          ? `Đã hoàn thành phiên học, +${studyReward(elapsedMs(active, now))} điểm.`
          : // The clock's own page shows that the time is up, over the place where a notice would lie.
            location.pathname === sessionPage
            ? undefined
            : "Đã hoàn thành phiên học.",
      );
    }
  }, [active?.id, remaining]);
  useEffect(() => {
    // A self-timed Golden session (clock support off) has no 20-minute stop. If the
    // student never presses "Em đã xong", it ends quietly at the cap, with no chime.
    if (
      active &&
      goldenActive &&
      !active.paused_at &&
      active.mode === "stopwatch" &&
      remaining >= SELF_TIMED_CAP_MINUTES * MINUTE &&
      completed.current !== active.id
    ) {
      completed.current = active.id;
      void act(
        () => buddy.completeFocus(),
        `Phiên Giờ vàng đã tự dừng ở phút ${SELF_TIMED_CAP_MINUTES}. Mở trang Giờ vàng để tự đánh giá.`,
      );
    }
  }, [active?.id, remaining]);
  const startWithPlan = (plan?: FocusPlan) =>
    act(async () => {
      await buddy.startFocus(plan);
      setSleepy(false);
      // Stay on the timer that started it (leaving would also drop full screen).
      if (location.pathname !== "/tap-trung" && location.pathname !== "/tap-trung-vang")
        navigate(beta.focusTimer ? "/tap-trung" : "/tap-trung-vang");
    });
  const checkIn = (mood: Mood) =>
    act(
      () => buddy.checkIn(mood),
      mood === "tired"
        ? "Cảm ơn bạn đã chia sẻ. Mình sẽ cùng bạn đi chậm lại."
        : "Đã lưu cảm xúc hôm nay. Thêm 10 điểm cho bạn!",
    );
  const page = pageTitle(location.pathname);
  const sections = useMemo(() => menuSections(beta), [beta]);
  const toggleTheme = () =>
    flipPalette(() => {
      void act(() =>
      buddy.savePreferences({
        ...buddy.progress.profile,
        theme: dark ? lastLightTheme.current : lastDarkTheme.current,
      }),
    );
    });
  // Share of the running countdown that has passed, for the ring on the phone's middle tab.
  const activeTotal = active && active.mode !== "stopwatch" ? plannedMs(active) : 0;
  const sessionDone = active ? (activeTotal ? 1 - Math.max(0, Math.min(1, remaining / activeTotal)) : 0.5) : null;
  useEffect(() => {
    document.title = tabTitleForFocus({
      page,
      active,
      remaining,
      restLeft,
      hideTime: goldenActive,
    });
  }, [page, active?.id, active?.mode, active?.paused_at, remaining, restLeft, goldenActive]);
  return (
    <MotionConfig
      reducedMotion={
        appearance.motion === "off" || appearance.motion === "minimal"
          ? "always"
          : "user"
      }
    >
      <div
        data-theme={buddy.progress.profile.theme}
        data-palette={dark ? "dark" : "light"}
        data-motion={appearance.motion}
        data-backdrop={appearance.backdrop}
        data-font-scale={appearance.fontScale}
        data-font-style={appearance.fontStyle}
        style={
          palette(
            buddy.progress.profile.theme,
            appearance.accent,
          ) as CSSProperties
        }
        className={`app ${active ? "focus-active" : ""}`}
      >
        <a
          className="skip-link"
          href="#main-content"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("main-content")?.focus();
          }}
        >
          Bỏ qua điều hướng
        </a>
        {drawer && (
          <SiteMenu
            state={drawer}
            sections={sections}
            dark={dark}
            onClose={dismissMenu}
            onPick={() => setMenu(false)}
            onChat={() => {
              setMenu(false);
              setChat(true);
            }}
            onTheme={toggleTheme}
            onSettings={openSettings}
          />
        )}
        <div className="workspace workspace-topnav" inert={menu}>
          <SiteHeader
            entries={navEntries}
            live={Boolean(active)}
            tone={NIGHT_PAGES.has(location.pathname) ? "night" : undefined}
            dark={dark}
            name={displayName(buddy.progress.profile.display_name)}
            session={
              sessionPage && location.pathname !== sessionPage
                ? {
                    to: sessionPage,
                    resting: !active,
                    // The golden session hides its time on purpose, so the bar does too.
                    text: active
                      ? goldenActive
                        ? "Giờ vàng"
                        : clockText(remaining, active.mode === "stopwatch")
                      : clockText(restLeft),
                  }
                : null
            }
            menuOpen={menu}
            menuButton={menuTrigger}
            onMenu={() => setMenu(true)}
            onChat={() => setChat(true)}
            onTheme={toggleTheme}
            onSettings={openSettings}
          />
          <main
            id="main-content"
            className="ui-main"
            tabIndex={-1}
            data-frame={FULL_PAGES.has(location.pathname) ? "full" : "page"}
          >
            {buddy.loading && (
              <div className="inline-notice">
                <LoaderCircle size={16} className="spin" /> Đang tải góc học tập
                của bạn…
              </div>
            )}
            {buddy.error && (
              <div className="inline-notice error" role="alert">
                {buddy.error}
              </div>
            )}
            <BedtimeNudge now={now} hidden={Boolean(active) || FULL_PAGES.has(location.pathname)} />
            <Boundary key={location.pathname}>
              <div className="route-view" ref={routeView}>
              <Routes location={location}>
                <Route
                  path="/"
                  element={
                    <Dashboard
                      buddy={buddy}
                      now={now}
                      sleepy={sleepy}
                      setSleepy={setSleepy}
                      busy={busy}
                      start={startWithPlan}
                      checkIn={checkIn}
                      remaining={remaining}
                      openChat={() => setChat(true)}
                    />
                  }
                />
                <Route
                  path="/tap-trung"
                  element={
                    <BetaGate id="focusTimer" openSettings={openSettings}>
                    <Suspense fallback={<PageLoading>Đang mở đồng hồ tập trung…</PageLoading>}>
                    <FocusPage
                      buddy={buddy}
                      now={now}
                      busy={busy}
                      start={startWithPlan}
                      cancel={() =>
                        act(
                          () => buddy.cancelFocus(),
                          "Phiên đã kết thúc. Hãy quay lại khi bạn sẵn sàng.",
                        )
                      }
                      finish={() =>
                        act(
                          () => buddy.completeFocus(),
                          "Đã lưu phiên tập trung.",
                        )
                      }
                    />
                    </Suspense>
                    </BetaGate>
                  }
                />
                <Route
                  path="/nhiem-vu"
                  element={
                    <BetaGate id="missions" openSettings={openSettings}>
                      <MissionsPage buddy={buddy} busy={busy} />
                    </BetaGate>
                  }
                />
                <Route
                  path="/ban-dong-hanh"
                  element={
                    <BetaGate id="companion" openSettings={openSettings}>
                    <Suspense fallback={<PageLoading>Đang mở không gian bạn đồng hành…</PageLoading>}>
                      <BuddyStudio
                        profile={buddy.progress.profile}
                        paused={!!active}
                        onSave={(changes) =>
                          buddy.savePreferences({
                            ...buddy.progress.profile,
                            ...changes,
                          })
                        }
                      />
                    </Suspense>
                    </BetaGate>
                  }
                />
                <Route
                  path="/tro-choi/:slug?"
                  element={
                    <BetaGate id="games" openSettings={openSettings}>
                    <Suspense fallback={<PageLoading>Đang mở trò chơi…</PageLoading>}>
                      <>
                        {rest && beta.focusTimer && (
                          <NavLink className="f3-break-banner" to="/tap-trung">
                            <Clock3 size={17} />
                            {restLeft > 0
                              ? `Giờ nghỉ còn ${clockText(restLeft)}`
                              : "Hết giờ nghỉ. Trở lại bàn học"}
                            <ArrowRight size={16} />
                          </NavLink>
                        )}
                        <Games
                          profile={buddy.progress.profile}
                          countdown={
                            active && !goldenActive
                              ? clockText(
                                  remaining,
                                  active.mode === "stopwatch",
                                )
                              : null
                          }
                        />
                      </>
                    </Suspense>
                    </BetaGate>
                  }
                />
                <Route
                  path="/thu-thach"
                  element={
                    <Suspense fallback={<PageLoading>Đang mở thử thách…</PageLoading>}>
                      <Challenges openChat={() => setChat(true)} />
                    </Suspense>
                  }
                />
                <Route
                  path="/am-nhac"
                  element={
                    <BetaGate id="music" openSettings={openSettings}>
                      <Suspense fallback={<PageLoading>Đang mở góc âm nhạc…</PageLoading>}>
                        <Music />
                      </Suspense>
                    </BetaGate>
                  }
                />
                <Route
                  path="/thao-luan"
                  element={
                    <Suspense fallback={<PageLoading>Đang mở phòng thảo luận…</PageLoading>}>
                      <Discussion openAccount={() => setSettings(true)} />
                    </Suspense>
                  }
                />
                <Route
                  path="/tap-trung-vang"
                  element={
                    // "20 phút tập trung vàng": mission-first full-screen countdown timer, set to 20 minutes.
                    <Suspense fallback={<PageLoading>Đang mở 20 phút tập trung vàng…</PageLoading>}>
                    <FocusPage
                      title="20 phút tập trung vàng"
                      autoFullscreen
                      requireMission
                      intro={<GoldenWays current="/tap-trung-vang" />}
                      lead={
                        <Suspense fallback={null}>
                          <GoldenHub sessions={buddy.progress.focus_sessions} now={now} />
                        </Suspense>
                      }
                      buddy={buddy}
                      now={now}
                      busy={busy}
                      start={startWithPlan}
                      cancel={() =>
                        act(
                          () => buddy.cancelFocus(),
                          "Phiên đã kết thúc. Hãy quay lại khi bạn sẵn sàng.",
                        )
                      }
                      finish={() =>
                        act(
                          () => buddy.completeFocus(),
                          "Đã lưu phiên tập trung.",
                        )
                      }
                    />
                    </Suspense>
                  }
                />
                <Route
                  path={GOLDEN_TASK_PATH}
                  element={
                    <Suspense fallback={<PageLoading>Đang mở nhiệm vụ 20 phút…</PageLoading>}>
                      <GoldenFocus buddy={buddy} now={now} />
                    </Suspense>
                  }
                />
                <Route
                  path="/nghien-cuu"
                  element={
                    <Suspense fallback={<PageLoading>Đang mở hồ sơ nghiên cứu…</PageLoading>}>
                      <ResearchPage />
                    </Suspense>
                  }
                />
                <Route
                  path={CLASS_SCAN_PATH}
                  element={
                    <Suspense fallback={<PageLoading>Đang mở trang nhận kết quả của lớp…</PageLoading>}>
                      <ClassScanPage />
                    </Suspense>
                  }
                />
                <Route
                  path={URGE_SOS_PATH}
                  element={
                    <Suspense fallback={<PageLoading>Đang mở 90 giây với cơn muốn lướt…</PageLoading>}>
                      <UrgeSOS />
                    </Suspense>
                  }
                />
                <Route
                  path={LETTER_PATH}
                  element={
                    <Suspense fallback={<PageLoading>Đang mở thư gửi 7 tuần sau…</PageLoading>}>
                      <LetterPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/gioi-thieu-du-an"
                  element={
                    <Suspense fallback={<PageLoading night>Đang mở trang giới thiệu dự án…</PageLoading>}>
                      <ProjectPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/popcorn-detox"
                  element={
                    <Suspense fallback={<PageLoading>Đang mở chiến dịch Popcorn Brain Detox…</PageLoading>}>
                      <DetoxPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/ba-nha-dong-hanh"
                  element={
                    <Suspense fallback={<PageLoading>Đang mở mô hình Ba nhà đồng hành…</PageLoading>}>
                      <FamilyPage openChat={() => setChat(true)} />
                    </Suspense>
                  }
                />
                <Route
                  path={FAMILY_GOLDEN_PATH}
                  element={
                    <Suspense fallback={<PageLoading>Đang mở Giờ vàng cùng con…</PageLoading>}>
                      <FamilyGoldenPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/hanh-trinh"
                  element={
                    <ProgressPage buddy={buddy} now={now} beta={beta} />
                  }
                />
                <Route
                  path="/giao-dien"
                  element={
                    <BetaGate id="themeStudio" openSettings={openSettings}>
                    <Suspense fallback={<PageLoading>Đang tải giao diện…</PageLoading>}>
                      <ThemeStudio
                        theme={buddy.progress.profile.theme}
                        onTheme={(theme) =>
                          act(() =>
                            buddy.savePreferences({
                              ...buddy.progress.profile,
                              theme,
                            }),
                          )
                        }
                      />
                    </Suspense>
                    </BetaGate>
                  }
                />
                <Route
                  path="/the-gioi-3d/*"
                  element={
                    <BetaGate id="world3d" openSettings={openSettings}>
                      <Suspense fallback={<PageLoading>Đang mở phòng học…</PageLoading>}>
                        <World profile={buddy.progress.profile} />
                      </Suspense>
                    </BetaGate>
                  }
                />
                {voiceLabEnabled() && (
                  <Route
                    path="/voice-lab"
                    element={
                      <Suspense fallback={null}>
                        <VoiceLab />
                      </Suspense>
                    }
                  />
                )}
                <Route
                  path="*"
                  element={<NotFound />}
                />
              </Routes>
              </div>
            </Boundary>
          </main>
          <SiteFooter
            sections={sections}
            online={buddy.cloudConnected || buddy.mode === "online"}
            onStorage={openSettings}
          />
        </div>
        <TabBar done={sessionDone} />
        <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.18 } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <CheckCheck size={20} />
            <span>{toast}</span>
            <button
              className="icon-button"
              aria-label="Đóng thông báo"
              onClick={() => setToast("")}
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
        </AnimatePresence>
        <SiteStatus />
        <Suspense fallback={null}>
          <FloatingBuddy
            kind={buddy.progress.profile.companion as CompanionKind}
            color={buddy.progress.profile.color as CompanionColor}
            accessory={buddy.progress.profile.accessory}
            buddyName={buddy.progress.profile.buddy_name}
            suppressed={buddySuppressed}
            completedSessionsCount={completedSessionsCount}
            completedTasksCount={completedTasksCount}
            cancelledSessionsCount={cancelledSessionsCount}
            onOpenMainChat={() => setChat(true)}
            reducedMotion={
              appearance.motion === "off" || appearance.motion === "minimal"
            }
          />
        </Suspense>
        {tour && (
          <Suspense fallback={null}>
            <Tour
              state={tour}
              buddyName={buddy.progress.profile.buddy_name.trim() || "Buddy"}
              kind={buddy.progress.profile.companion as CompanionKind}
              color={buddy.progress.profile.color as CompanionColor}
              accessory={buddy.progress.profile.accessory}
            />
          </Suspense>
        )}
        {settings && (
          <SettingsModal buddy={buddy} beta={beta} dark={dark} onTheme={toggleTheme} close={() => setSettings(false)} />
        )}
        {chat && (
          <ChatModal
            buddy={buddy}
            plannerOnly={!beta.tutorModes}
            close={() => setChat(false)}
          />
        )}
      </div>
    </MotionConfig>
  );
}
function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}
type HomeProps = {
  buddy: Buddy;
  now: number;
  sleepy: boolean;
  setSleepy: (v: boolean) => void;
  busy: boolean;
  start: (plan: FocusPlan) => void;
  checkIn: (m: Mood) => void;
  remaining: number;
  openChat: () => void;
};
/**
 * The home page follows the research: survey and the four solutions. The
 * earlier gamified home is a beta feature that can be switched on in Settings.
 */
function Dashboard(props: HomeProps) {
  const beta = useBeta();
  const navigate = useNavigate();
  if (beta.gamifiedHome)
    return (
      <GamifiedHome
        {...props}
        // Without the free timer (a beta page), focus actions lead to the golden 20 minutes.
        start={beta.focusTimer ? props.start : () => navigate("/tap-trung-vang")}
        focusTimer={beta.focusTimer}
      />
    );
  const active = props.buddy.progress.focus_sessions.find((s) => s.status === "active");
  return (
    <ResearchHome
      name={displayName(props.buddy.progress.profile.display_name)}
      now={props.now}
      sessions={props.buddy.progress.focus_sessions}
      goldenRunning={Boolean(active?.task_id?.startsWith(GOLDEN_PREFIX))}
      openChat={props.openChat}
    />
  );
}
function GamifiedHome({
  buddy,
  now,
  sleepy,
  setSleepy,
  busy,
  start,
  checkIn,
  remaining,
  openChat,
  focusTimer,
}: HomeProps & { focusTimer: boolean }) {
  const navigate = useNavigate();
  const active = buddy.progress.focus_sessions.find(
    (s) => s.status === "active",
  );
  const sessions = buddy.progress.focus_sessions.filter(
    (s) => s.status === "completed",
  );
  const mood = buddy.progress.check_ins.find((c) => c.day === today());
  const appearance = useAppearance();
  const visibleWidgets = appearance.widgets.join(" ");
  const reducedMotion =
    appearance.motion === "off" || appearance.motion === "minimal";
  const [settings, writeSettings] = useFocusSettings();
  const [editingGoals, setEditingGoals] = useState(false);
  const [dayGoalDraft, setDayGoalDraft] = useState(String(settings.dayGoal));
  const [weekGoalDraft, setWeekGoalDraft] = useState(String(settings.weekGoal));
  const [moodBurst, setMoodBurst] = useState(0);
  useEffect(() => {
    setDayGoalDraft(String(settings.dayGoal));
    setWeekGoalDraft(String(settings.weekGoal));
  }, [settings.dayGoal, settings.weekGoal]);
  const plan = selectedPlan(settings);
  const stopwatch = (active?.mode ?? plan.mode) === "stopwatch";
  const plannedReward = studyReward(
    active ? plannedMs(active) : plan.minutes * MINUTE,
  );
  const rest = active ? undefined : latestBreak(buddy.progress.focus_sessions);
  const restMs = rest ? Math.max(0, Date.parse(rest.break_ends_at!) - now) : 0;
  const minutes = Math.floor(
    sessions.reduce((sum, s) => sum + elapsedMs(s), 0) / MINUTE,
  );
  const [quoteIdx, setQuoteIdx] = useState(0);
  const weekStats = studyWeek(sessions, now);
  const todayMinutes = weekStats.days[6]?.minutes ?? 0;
  const dailyPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, settings.dayGoal)) * 100),
  );
  const weeklyPct = Math.min(
    100,
    Math.round((weekStats.total / Math.max(1, settings.weekGoal)) * 100),
  );
  const todayKey = today();
  const habitsDoneToday = (buddy.progress.daily_habits?.[todayKey] ?? []).length;
  const timeCtx = timeOfDayContext(now);
  const heatmap = studyHeatmap(sessions, buddy.progress.check_ins, now, 21);
  const spotlight = dailySpotlight({
    dayKey: todayKey,
    todayMinutes,
    dayGoal: settings.dayGoal,
    habitsDone: habitsDoneToday,
    exercisesDone: buddy.progress.completed_exercises.length,
    hasMoodToday: !!mood,
  });
  const stepHint = firstStepHint({
    todayMinutes,
    dayGoal: settings.dayGoal,
    streak: weekStats.streak,
    habitsDone: habitsDoneToday,
  });
  const checkInCount =
    buddy.progress.counts?.checkin ?? buddy.progress.check_ins.length;
  const animCheckIns = useAnimatedNumber(checkInCount, reducedMotion);
  const animMinutes = useAnimatedNumber(minutes, reducedMotion);
  const animXp = useAnimatedNumber(buddy.progress.profile.total_xp, reducedMotion);
  const xpToNext = 100 - (buddy.progress.profile.total_xp % 100);
  const weeklyTrendShort =
    weekStats.trend === "up"
      ? `+${weekStats.delta} phút`
      : weekStats.trend === "down"
        ? `−${Math.abs(weekStats.delta)} phút`
        : "Ổn định";
  const weeklyTrendNote =
    weekStats.trend === "up"
      ? `Tăng ${weekStats.delta} phút so với tuần trước (${weekStats.previousTotal} phút)`
      : weekStats.trend === "down"
        ? `Giảm ${Math.abs(weekStats.delta)} phút so với tuần trước (${weekStats.previousTotal} phút)`
        : `Bằng tuần trước (${weekStats.previousTotal} phút)`;
  const companionName =
    buddy.progress.profile.buddy_name ||
    COMPANIONS.find((c) => c.id === buddy.progress.profile.companion)?.name ||
    "Cáo Mây";
  const handleSpotlightAction = () => {
    if (spotlight.actionType === "focus") {
      if (active || rest) navigate(focusTimer ? "/tap-trung" : "/tap-trung-vang");
      else start(plan);
    } else if (spotlight.actionType === "missions") {
      navigate("/nhiem-vu");
    } else if (spotlight.actionType === "habits") {
      document.getElementById("daily-habits-card")?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    } else if (spotlight.actionType === "mood") {
      document.getElementById("mood-checkin-card")?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  };
  return (
    <>
      <PageTitle
        title={greeting(buddy.progress.profile.display_name)}
        description={timeCtx.subtitle}
      >
        <div className="date-chip">
          <Sun size={17} />
          {new Intl.DateTimeFormat(locale, {
            weekday: "long",
            day: "numeric",
            month: "numeric",
            timeZone: "Asia/Ho_Chi_Minh",
          }).format(new Date(now))}
        </div>
      </PageTitle>
      <GoldenHomeFeature
        running={!!active?.task_id?.startsWith(GOLDEN_PREFIX)}
      />
      <TopCampaignBanner />
      <div className="stats-row stats-ribbon">
        <Stat
          icon={<Flame size={20} />}
          label="Ngày đã điểm danh"
          value={number(animCheckIns.display)}
          unit="ngày"
          hint={
            weekStats.streak > 0
              ? `Chuỗi ${weekStats.streak} ngày tập trung`
              : "Điểm danh ngay để nhận +10 điểm"
          }
          pulsing={animCheckIns.pulsing}
          color="peach"
        />
        <Stat
          icon={<Clock3 size={20} />}
          label="Thời gian đã tập trung"
          value={number(animMinutes.display)}
          unit="phút"
          hint={
            todayMinutes > 0
              ? `Hôm nay đã học ${todayMinutes} phút`
              : "Khởi động bằng phiên 15 phút"
          }
          pulsing={animMinutes.pulsing}
          color="mint"
        />
        <Stat
          icon={<Sparkles size={20} />}
          label="Điểm kinh nghiệm"
          value={number(animXp.display)}
          unit="điểm"
          hint={
            `Cấp ${buddy.progress.profile.level} · còn ${xpToNext} điểm lên cấp`
          }
          pulsing={animXp.pulsing}
          color="lavender"
        />
      </div>
      <section
        className="daily-goal-strip card"
        aria-label="Mục tiêu tập trung hôm nay và trong tuần"
      >
        <div className="goal-strip-grid">
          <div className={`goal-item${dailyPct >= 100 ? " goal-met" : ""}`}>
            <div className="daily-goal-head">
              <span className="daily-goal-title">
                <Target size={16} />
                <strong>Mục tiêu hôm nay</strong>
              </span>
              <span className="daily-goal-nums">
                <strong>{todayMinutes}</strong>/{settings.dayGoal} phút ·{" "}
                {weekStats.streak} ngày liên tiếp
              </span>
            </div>
            <div className="progress-track">
              <span style={{ width: `${dailyPct}%` }} />
            </div>
          </div>
          <div className={`goal-item${weeklyPct >= 100 ? " goal-met" : ""}`}>
            <div className="daily-goal-head">
              <span className="daily-goal-title">
                <TrendingUp size={16} />
                <strong>Mục tiêu tuần</strong>
              </span>
              <span className="daily-goal-nums weekly-goal-meta">
                <span>
                  <strong>{weekStats.total}</strong>/{settings.weekGoal} phút
                </span>
                <span
                  className={`weekly-trend trend-${weekStats.trend}`}
                  data-trend={weekStats.trend}
                  title={weeklyTrendNote}
                  aria-label={weeklyTrendNote}
                >
                  {weekStats.trend === "up" ? (
                    <ArrowUpRight size={13} strokeWidth={2.5} aria-hidden="true" />
                  ) : weekStats.trend === "down" ? (
                    <ArrowDownRight size={13} strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                  )}
                  <span>{weeklyTrendShort}</span>
                </span>
                <button
                  type="button"
                  className={`goal-edit-btn${editingGoals ? " active" : ""}`}
                  aria-expanded={editingGoals}
                  aria-label="Điều chỉnh mục tiêu tập trung"
                  title="Điều chỉnh mục tiêu"
                  onClick={() => setEditingGoals((v) => !v)}
                >
                  <SlidersHorizontal size={13} />
                </button>
              </span>
            </div>
            <div className="progress-track">
              <span style={{ width: `${weeklyPct}%` }} />
            </div>
          </div>
        </div>
        <div className="study-heatmap-row">
          <div className="study-heatmap-meta">
            <span className="study-heatmap-title">
              <strong>Nhịp học 21 ngày</strong>
              <span className="study-heatmap-count">
                {heatmap.activeDays}/{heatmap.totalDays}{" "}
                ngày có hoạt động
              </span>
            </span>
            <span className="study-heatmap-nudge">{stepHint}</span>
          </div>
          <div className="study-heatmap-bar">
            <div
              className="study-heatmap-cells"
              role="img"
              aria-label={
                `Nhịp học 21 ngày: ${heatmap.activeDays} ngày có hoạt động`
              }
            >
              {heatmap.cells.map((cell) => {
                const label =
                  cell.minutes > 0
                    ? `${cell.shortLabel}: ${cell.minutes} phút tập trung`
                    : cell.checkedIn
                      ? `${cell.shortLabel}: Đã điểm danh`
                      : `${cell.shortLabel}: Chưa có hoạt động`;
                return (
                  <span
                    key={cell.day}
                    className={`heat-cell lvl-${cell.intensity}${cell.isToday ? " is-today" : ""}`}
                    title={label}
                  />
                );
              })}
            </div>
            <div className="study-heatmap-legend" aria-hidden="true">
              <span>Ít</span>
              <i className="heat-cell lvl-0" />
              <i className="heat-cell lvl-1" />
              <i className="heat-cell lvl-2" />
              <i className="heat-cell lvl-3" />
              <i className="heat-cell lvl-4" />
              <span>Nhiều</span>
            </div>
          </div>
        </div>
        {editingGoals && (
          <form
            className="goal-editor-row"
            onSubmit={(e) => {
              e.preventDefault();
              const nextDay = Math.max(1, Math.min(480, Math.round(Number(dayGoalDraft) || settings.dayGoal)));
              const nextWeek = Math.max(1, Math.min(3360, Math.round(Number(weekGoalDraft) || settings.weekGoal)));
              writeSettings({ dayGoal: nextDay, weekGoal: nextWeek });
              setEditingGoals(false);
            }}
          >
            <label>
              <span>Phút mỗi ngày</span>
              <input
                type="number"
                min={1}
                max={480}
                value={dayGoalDraft}
                onChange={(e) => setDayGoalDraft(e.target.value)}
              />
            </label>
            <label>
              <span>Phút mỗi tuần</span>
              <input
                type="number"
                min={1}
                max={3360}
                value={weekGoalDraft}
                onChange={(e) => setWeekGoalDraft(e.target.value)}
              />
            </label>
            <button type="submit" className="button primary goal-save-btn">
              <Check size={14} /> Xong
            </button>
          </form>
        )}
      </section>
      <RecommendationsSection
        context={{
          todayMinutes,
          dayGoal: settings.dayGoal,
          weekMinutes: weekStats.total,
          weekGoal: settings.weekGoal,
          weekTrend: weekStats.trend,
          completedExercises: buddy.progress.completed_exercises.length,
          totalExercises: EXERCISES.length,
          habitsDone: habitsDoneToday,
          totalHabits: DAILY_HABITS.length,
          mood: mood?.mood,
          hasActiveSession: Boolean(active),
          hour: Number(
            new Intl.DateTimeFormat("en-GB", {
              hour: "numeric",
              hour12: false,
              timeZone: "Asia/Ho_Chi_Minh",
            }).format(new Date(now)),
          ),
        }}
        onSelect={(rec: StudyRecommendation) => {
          if (rec.action.type === "focus") {
            start({
              ...plan,
              mode: "custom",
              minutes: rec.action.minutes,
              goal: rec.action.goal,
            });
          } else if (rec.action.type === "route") {
            navigate(rec.action.to);
          } else {
            openChat();
          }
        }}
      />
      <div className="dashboard-grid" data-widgets={visibleWidgets}>
        <div className="dashboard-main">
          {focusTimer && (
          <section className="focus-hero">
            <div className="hero-copy">
              <span className="hero-label">
                {active && !active.paused_at && (
                  <span className="live-dot live-active" aria-hidden="true" />
                )}
                {active
                  ? active.paused_at
                    ? "Phiên học tạm dừng"
                    : "Đang tập trung"
                  : rest
                    ? "Giờ nghỉ"
                    : "Phiên học tiếp theo"}
              </span>
              <h2>
                {active
                  ? active.goal || "Học cùng Buddy"
                  : rest
                    ? restMs
                      ? "Đến giờ nghỉ rồi"
                      : "Sẵn sàng học tiếp?"
                    : plan.goal ||
                      (stopwatch
                        ? "Bấm giờ cùng Buddy"
                        : `Tập trung ${plan.minutes} phút`)}
              </h2>
              <p>
                {active
                  ? stopwatch
                    ? "Thời gian đã học"
                    : "Thời gian còn lại"
                  : rest
                    ? restMs
                      ? "Thời gian nghỉ còn lại"
                      : "Bắt đầu khi bạn sẵn sàng."
                    : "Đồng hồ sẽ dùng chế độ và mục tiêu bạn đã chọn."}
                {(active || (rest && restMs > 0)) && (
                  <>
                    {" "}
                    ·{" "}
                    <strong>
                      {clockText(
                        active ? remaining : restMs,
                        !!active && stopwatch,
                      )}
                    </strong>
                  </>
                )}
              </p>
              {!active && !rest && (
                <div
                  className="hero-durations"
                  role="group"
                  aria-label="Chọn nhanh thời lượng tập trung"
                >
                  {QUICK_DURATIONS.map((mins) => {
                    const chosen = isPresetActive(
                      settings.mode,
                      settings.custom,
                      mins,
                    );
                    return (
                      <button
                        key={mins}
                        type="button"
                        className={`hero-dur-btn${chosen ? " active" : ""}`}
                        aria-pressed={chosen}
                        onClick={() =>
                          writeSettings(presetPatchForMinutes(mins))
                        }
                      >
                        {mins}
                        p
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                disabled={busy}
                className="button primary"
                onClick={
                  active || rest
                    ? () => navigate("/tap-trung")
                    : () => start(plan)
                }
              >
                <Play size={16} fill="currentColor" />
                {active
                  ? "Trở lại phiên tập trung"
                  : rest
                    ? "Về đồng hồ"
                    : "Bắt đầu tập trung"}
                <ArrowRight size={17} />
              </button>
              {!rest && (
                <span className="hero-reward">
                  <Sparkles size={13} />
                  {stopwatch
                    ? "Tính điểm theo thời gian đã học"
                    : `Hoàn thành phiên · +${plannedReward} điểm`}
                </span>
              )}
            </div>
            <StudyNook>
              <BuddyArt buddy={buddy} sleepy={sleepy} size={190} />
            </StudyNook>
          </section>
          )}
          <section
            className={`card spotlight-card${spotlight.completed ? " done" : ""}`}
            aria-label="Thử thách hôm nay"
          >
            <div className="spotlight-top">
              <div className="spotlight-copy">
                <h2>{spotlight.title}</h2>
                <p>{spotlight.summary}</p>
              </div>
              {spotlight.completed ? (
                <span className="spotlight-done-tag">
                  <Check size={14} strokeWidth={2.5} />
                  Đã hoàn thành
                </span>
              ) : (
                <button
                  type="button"
                  className="button spotlight-cta"
                  disabled={busy}
                  onClick={handleSpotlightAction}
                >
                  {spotlight.actionLabel}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
            <div className="spotlight-foot">
              <div className="progress-track spotlight-track">
                <span style={{ width: `${spotlight.pct}%` }} />
              </div>
              <span className="spotlight-nums">
                <strong>
                  {spotlight.current}/{spotlight.target}
                </strong>{" "}
                {spotlight.unit}
              </span>
            </div>
          </section>
          <DailyHabitsCard buddy={buddy} busy={busy} />
          <section className="card missions-card">
            <div className="section-heading">
              <div>
                <h2>Nhiệm vụ khởi đầu</h2>
              </div>
              <NavLink className="text-link" to="/nhiem-vu">
                Xem tất cả <ArrowRight size={15} />
              </NavLink>
            </div>
            <MissionRows buddy={buddy} />
          </section>
          <section className="daily-thought">
            <span className="quote-mark">“</span>
            <div>
              <span>Một lời nhắn nhỏ</span>
              <p>{DAILY_QUOTES[quoteIdx % DAILY_QUOTES.length]}</p>
            </div>
            <button
              type="button"
              className="quote-next"
              aria-label="Lời nhắn khác"
              title="Đổi lời nhắn khác"
              onClick={() => setQuoteIdx((n) => (n + 1) % DAILY_QUOTES.length)}
            >
              <RefreshCw size={15} />
            </button>
          </section>
        </div>
        <div className="dashboard-side">
          <section className="card friend-card">
            <div className="section-heading">
              <h2>Bạn đồng hành</h2>
              <NavLink
                to="/ban-dong-hanh"
                className="icon-button"
                aria-label="Tùy chỉnh bạn đồng hành"
              >
                <Settings size={17} />
              </NavLink>
            </div>
            <div className="friend-scene">
              <div className="friend-halo" />
              <BuddyArt buddy={buddy} sleepy={sleepy} size={210} />
              <span className="friend-plant">
                <Sprout size={27} />
              </span>
            </div>
            <h3>
              {companionName}
              <span className="tiny-tag">
                Cấp {buddy.progress.profile.level}
              </span>
            </h3>
            <p>
              {sleepy
                ? "Chế độ nghỉ ngơi đang bật."
                : active
                  ? "Đang đồng hành yên lặng trong phiên học."
                  : timeCtx.buddyLine}
            </p>
            <div className="xp-label">
              <span>
                <Leaf size={12} /> Tiến độ cấp bậc
              </span>
              <strong>{buddy.progress.profile.total_xp % 100}/100 điểm</strong>
            </div>
            <div className="progress-track">
              <span
                style={{ width: `${buddy.progress.profile.total_xp % 100}%` }}
              />
            </div>
            <button className="friend-rest" onClick={() => setSleepy(!sleepy)}>
              {sleepy ? <Sun size={15} /> : <Moon size={15} />}
              {sleepy ? "Tiếp tục học" : "Chế độ nghỉ ngơi"}
            </button>
          </section>
          <section id="mood-checkin-card" className="card mood-card">
            <h2>Hôm nay bạn thấy sao?</h2>
            <p>
              {mood
                ? "Cảm xúc của bạn đã được ghi nhận hôm nay."
                : "Cảm xúc nào cũng xứng đáng được lắng nghe."}
            </p>
            <div className="mood-options">
              {(
                [
                  { id: "great", emoji: "☺", label: "Rất vui" },
                  { id: "okay", emoji: "◡", label: "Bình thường" },
                  { id: "tired", emoji: "☾", label: "Hơi mệt" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  className={`mood-option ${mood?.mood === m.id ? "chosen" : ""}`}
                  disabled={!!mood || busy}
                  onClick={() => {
                    setMoodBurst((n) => n + 1);
                    checkIn(m.id);
                  }}
                >
                  <span className={`mood-face ${m.id}`}>{m.emoji}</span>
                  {m.label}
                  {mood?.mood === m.id && <Check size={12} />}
                </button>
              ))}
            </div>
            {moodBurst > 0 && (
              <span key={moodBurst} className="spark-burst mood-burst" aria-hidden="true">
                <i /><i /><i /><i /><i /><i />
              </span>
            )}
          </section>
          <button className="assistant-card" onClick={openChat}>
            <span>
              <Sparkles size={21} />
            </span>
            <div>
              <strong>Cần một chút gợi ý?</strong>
              <small>Cùng trò chuyện, cùng gỡ rối.</small>
            </div>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
      <CampaignShowcase />
    </>
  );
}
function habitIcon(kind: HabitIcon) {
  switch (kind) {
    case "water":
      return <Droplets size={17} />;
    case "stretch":
      return <Activity size={17} />;
    case "eyes":
      return <Eye size={17} />;
    case "desk":
      return <CheckCircle2 size={17} />;
    case "breathe":
      return <Wind size={17} />;
  }
}
function DailyHabitsCard({ buddy, busy }: { buddy: Buddy; busy: boolean }) {
  const day = today();
  const checked = new Set(buddy.progress.daily_habits?.[day] ?? []);
  const rewarded = new Set(buddy.progress.daily_habit_rewards?.[day] ?? []);
  const [xpPop, setXpPop] = useState<{ id: string; amount: number; seq: number } | null>(null);
  const popTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (popTimer.current !== null) window.clearTimeout(popTimer.current);
    },
    [],
  );
  const doneCount = DAILY_HABITS.filter((h) => checked.has(h.id)).length;
  const pct = Math.round((doneCount / DAILY_HABITS.length) * 100);
  const allDone = doneCount === DAILY_HABITS.length;

  async function onToggle(id: string) {
    if (busy) return;
    try {
      const res = await buddy.toggleHabit(id);
      if (res.awarded_xp > 0) {
        if (popTimer.current !== null) window.clearTimeout(popTimer.current);
        setXpPop((prev) => ({
          id,
          amount: res.awarded_xp,
          seq: (prev?.seq ?? 0) + 1,
        }));
        // The chip clears itself when its float animation ends, so it never
        // vanishes mid-fade on a busy frame; the timer covers reduced motion,
        // where the animation does not run.
        popTimer.current = window.setTimeout(() => setXpPop(null), 1400);
      }
    } catch {
      /* Lỗi đã được hiển thị qua trạng thái buddy.error. */
    }
  }

  return (
    <section
      id="daily-habits-card"
      className={`card habits-card ${allDone ? "habits-all-done" : ""}`}
      aria-label="Thói quen hằng ngày"
    >
      <div className="section-heading habits-head">
        <div>
          <h2>Thói quen hôm nay</h2>
        </div>
        <span className={`habits-counter ${allDone ? "complete" : ""}`}>
          {allDone ? (
            <>
              <Sparkles size={13} /> Đủ {doneCount}/{DAILY_HABITS.length}
            </>
          ) : (
            `${doneCount}/${DAILY_HABITS.length}`
          )}
        </span>
      </div>
      <div className="progress-track habits-progress">
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="habit-list" role="group" aria-label="Danh sách thói quen hôm nay">
        {DAILY_HABITS.map((habit) => {
          const isDone = checked.has(habit.id);
          const gotReward = rewarded.has(habit.id);
          const showPop = xpPop?.id === habit.id;
          return (
            <button
              key={habit.id}
              type="button"
              role="checkbox"
              aria-checked={isDone}
              disabled={busy}
              className={`habit-item ${isDone ? "done" : ""}`}
              onClick={() => void onToggle(habit.id)}
            >
              <span className="habit-box" aria-hidden="true">
                {isDone && <Check size={14} strokeWidth={2.8} />}
              </span>
              <span className={`habit-icon icon-${habit.icon}`} aria-hidden="true">
                {habitIcon(habit.icon)}
              </span>
              <span className="habit-copy">
                <strong>{habit.label}</strong>
                <small>{habit.hint}</small>
              </span>
              <span className={`habit-reward ${gotReward ? "earned" : ""}`}>
                {gotReward ? (
                  <>
                    <Check size={12} /> +{habit.reward} điểm
                  </>
                ) : (
                  `+${habit.reward} điểm`
                )}
              </span>
              {showPop && (
                <>
                  <span
                    key={xpPop.seq}
                    className="habit-xp-pop"
                    aria-hidden="true"
                    onAnimationEnd={() => {
                      if (popTimer.current !== null) window.clearTimeout(popTimer.current);
                      popTimer.current = null;
                      setXpPop(null);
                    }}
                  >
                    +{xpPop.amount} điểm
                  </span>
                  <span key={`b-${xpPop.seq}`} className="spark-burst" aria-hidden="true">
                    <i /><i /><i /><i /><i /><i />
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
function useAnimatedNumber(target: number, disabled: boolean) {
  const [display, setDisplay] = useState(target);
  const [pulsing, setPulsing] = useState(false);
  const prevRef = useRef(target);
  useEffect(() => {
    const start = prevRef.current;
    prevRef.current = target;
    if (disabled || target <= start) {
      setDisplay(target);
      return;
    }
    setPulsing(true);
    let raf = 0;
    const t0 = performance.now();
    const duration = 380;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const pulseTimer = window.setTimeout(() => setPulsing(false), 620);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(pulseTimer);
    };
  }, [target, disabled]);
  return { display, pulsing };
}
function Stat({
  icon,
  label,
  value,
  unit,
  hint,
  pulsing,
  color,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  unit: string;
  hint?: string;
  pulsing?: boolean;
  color: string;
}) {
  return (
    <div className={`stat-card${pulsing ? " metric-pulse" : ""}`}>
      <span className={`stat-icon ${color}`}>{icon}</span>
      <div className="stat-body">
        <span className="stat-label">{label}</span>
        <strong>
          {value} <small>{unit}</small>
        </strong>
        {hint && <span className="stat-hint">{hint}</span>}
      </div>
    </div>
  );
}
function MissionRows({ buddy }: { buddy: Buddy }) {
  const navigate = useNavigate();
  return (
    <div className="mission-list">
      {buddy.progress.missions.map((mission, i) => (
        <button
          className="mission-row"
          key={mission.id}
          onClick={() =>
            navigate(
              mission.id === "focus-first"
                ? "/tap-trung"
                : mission.id === "checkin-first"
                  ? "/"
                  : "/nhiem-vu",
            )
          }
        >
          <span
            className={`mission-icon ${["mint", "lavender", "peach"][i % 3]}`}
          >
            {mission.completed ? (
              <Check size={21} />
            ) : i === 0 ? (
              <Clock3 size={21} />
            ) : i === 1 ? (
              <BookOpen size={21} />
            ) : (
              <Heart size={21} />
            )}
          </span>
          <div>
            <strong>{mission.title}</strong>
            <span>{mission.description}</span>
          </div>
          <span className={`reward-tag ${mission.completed ? "done" : ""}`}>
            {mission.completed ? "Đã hoàn thành" : `+${mission.reward_xp} điểm`}
          </span>
          <ChevronRight size={15} />
        </button>
      ))}
    </div>
  );
}
function MissionsPage({ buddy }: { buddy: Buddy; busy: boolean }) {
  const [exercise, setExercise] = useState<(typeof EXERCISES)[number] | null>(
    null,
  );
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<{
    correct: boolean;
    awarded_xp: number;
    explanation: string;
  } | null>(null);
  const [subject, setSubject] = useState("all");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const subjects = Array.from(new Set(EXERCISES.map((ex) => ex.subject)));
  const visibleExercises = EXERCISES.map((ex, idx) => ({ ex, idx })).filter(
    ({ ex }) => subject === "all" || ex.subject === subject,
  );
  const completedCount = buddy.progress.completed_exercises.length;
  const submit = async () => {
    if (!exercise || choice === null) return;
    setSubmitting(true);
    setError("");
    try {
      setResult(await buddy.submitExercise(exercise.id, choice));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <>
      <PageTitle
        title="Những nhiệm vụ nhỏ, niềm vui lớn"
        description="Khám phá theo nhịp của bạn. Mỗi lần thử đều là một cơ hội để học."
      />
      <div className="campaign-pair-grid">
        <CampaignFigureCard
          assetId="card-what-to-know"
          compact
        />
        <CampaignFigureCard
          assetId="card-reset-guide"
          compact
        />
      </div>
      <section className="card">
        <div className="section-heading">
          <h2>Mục tiêu đầu tiên</h2>
          <Target size={20} />
        </div>
        <MissionRows buddy={buddy} />
      </section>
      <div className="section-heading standalone">
        <div>
          <h2>Thử thách dành cho bạn</h2>
        </div>
        <span className="muted">
          {completedCount}/{EXERCISES.length} bài tập đã hoàn thành
        </span>
      </div>
      <div className="filter-tabs mission-filters" role="group" aria-label="Lọc bài tập theo môn">
        <button
          type="button"
          className={`filter-tab${subject === "all" ? " active" : ""}`}
          aria-pressed={subject === "all"}
          onClick={() => setSubject("all")}
        >
          Tất cả ({EXERCISES.length})
        </button>
        {subjects.map((sub) => (
          <button
            key={sub}
            type="button"
            className={`filter-tab${subject === sub ? " active" : ""}`}
            aria-pressed={subject === sub}
            onClick={() => setSubject(sub)}
          >
            {sub}
          </button>
        ))}
      </div>
      <div className="exercise-grid">
        {visibleExercises.map(({ ex, idx }) => (
          <button
            className="card exercise-card"
            key={ex.id}
            onClick={() => {
              setExercise(ex);
              setChoice(null);
              setResult(null);
              setError("");
            }}
          >
            <span
              className={`exercise-art ${["mint", "peach", "lavender"][idx % 3]}`}
            >
              {idx % 3 === 0 ? (
                <Target size={40} strokeWidth={1.3} />
              ) : idx % 3 === 1 ? (
                <Sprout size={44} strokeWidth={1.3} />
              ) : (
                <BookOpen size={40} strokeWidth={1.3} />
              )}
            </span>
            <h3>{ex.title}</h3>
            <span className="exercise-subject">{ex.subject}</span>
            <p>{ex.question}</p>
            <div>
              <span className="reward-tag">
                {buddy.progress.completed_exercises.includes(ex.id) ? (
                  <>
                    <Check size={14} />
                    Đã hoàn thành
                  </>
                ) : (
                  "+30 điểm"
                )}
              </span>
              <ArrowRight size={18} />
            </div>
          </button>
        ))}
      </div>
      {exercise && (
        <Modal title={exercise.title} close={() => setExercise(null)}>
          <span className="pill">
            {exercise.subject} · +30 điểm lần đầu trả lời đúng
          </span>
          <h3 className="exercise-question">{exercise.question}</h3>
          <div className="answer-options">
            {exercise.options.map((option, i) => (
              <button
                key={option}
                aria-label={`Đáp án ${String.fromCharCode(65 + i)}: ${option}`}
                aria-pressed={choice === i}
                disabled={submitting || result?.correct}
                onClick={() => {
                  setChoice(i);
                  setResult(null);
                }}
                className={`answer-option ${choice === i ? "selected" : ""}`}
              >
                <span>{String.fromCharCode(65 + i)}</span>
                {option}
                {choice === i && <Check size={17} />}
              </button>
            ))}
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {result && (
            <div
              className={`exercise-feedback ${result.correct ? "correct" : ""}`}
              role="status"
            >
              <strong>
                {result.correct
                  ? `Đúng rồi! ${result.awarded_xp ? `+${result.awarded_xp} điểm` : "Bạn đã nhận điểm cho bài này."}`
                  : "Gần đúng rồi, thử suy nghĩ thêm nhé."}
              </strong>
              <p>{result.explanation}</p>
            </div>
          )}
          <div className="button-row">
            <button
              className="button secondary"
              onClick={() => setExercise(null)}
            >
              {result?.correct ? "Hoàn tất" : "Để sau"}
            </button>
            {!result?.correct && (
              <button
                className="button primary"
                disabled={choice === null || submitting}
                onClick={() => void submit()}
              >
                {submitting ? "Đang kiểm tra…" : "Kiểm tra câu trả lời"}
              </button>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
/**
 * "Tiến trình": the week of lanterns, the questions and the notebook. The
 * chart of the free timer, levels, moods and achievements belong to beta features.
 */
function ProgressPage({
  buddy,
  now,
  beta,
}: {
  buddy: Buddy;
  now: number;
  beta: BetaFlags;
}) {
  const [settings] = useFocusSettings();
  const sessions = buddy.progress.focus_sessions.filter(
    (s) => s.status === "completed",
  );
  const { days, total, previousTotal, delta, trend, streak } = studyWeek(
    sessions,
    now,
  );
  const weekday = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const dayLabel = (date: string) =>
    weekday.format(new Date(date + "T12:00:00Z"));
  const max = Math.max(20, settings.dayGoal, ...days.map((d) => d.minutes));
  const goalLineBottom = Math.min(96, Math.round((settings.dayGoal / max) * 100));
  const avgMinutes = Math.round(total / 7);
  const trendShort =
    trend === "up"
      ? `+${delta} phút`
      : trend === "down"
        ? `−${Math.abs(delta)} phút`
        : "Ổn định";
  const trendNote =
    trend === "up"
      ? `Tăng ${delta} phút so với tuần trước (${previousTotal} phút)`
      : trend === "down"
        ? `Giảm ${Math.abs(delta)} phút so với tuần trước (${previousTotal} phút)`
        : `Bằng tuần trước (${previousTotal} phút)`;
  const recentMoods = buddy.progress.check_ins.slice(0, 7);
  const moodMap = {
    great: { emoji: "☺", label: "Rất vui" },
    okay: { emoji: "◡", label: "Bình thường" },
    tired: { emoji: "☾", label: "Hơi mệt" },
  } as const;
  const gamified = beta.gamifiedHome;
  return (
    <>
      <Suspense fallback={<PageLoading>Đang mở tiến trình…</PageLoading>}>
        <ProgressReflection now={now} clock={buddy.progress.focus_sessions} />
      </Suspense>
      {gamified && (
        <div className="stats-row">
          <Stat
            icon={<Leaf size={21} />}
            label="Cấp độ hiện tại"
            value={String(buddy.progress.profile.level)}
            unit="cấp"
            color="mint"
          />
          <Stat
            icon={<Clock3 size={21} />}
            label="Phiên đã hoàn thành"
            value={String(buddy.progress.counts?.focus ?? sessions.length)}
            unit="phiên"
            color="peach"
          />
          <Stat
            icon={<BookOpen size={21} />}
            label="Bài tập đã hoàn thành"
            value={String(
              buddy.progress.counts?.exercise ??
                buddy.progress.completed_exercises.length,
            )}
            unit="bài"
            color="lavender"
          />
        </div>
      )}
      {beta.focusTimer && (
        <section className="card chart-card">
          <div className="section-heading">
            <div>
              <h2>7 ngày vừa qua</h2>
            </div>
            <div className="chart-head-meta">
              <span className="muted">
                {total}{" "}
                {`phút · TB ${avgMinutes} phút/ngày · ${streak} ngày liên tiếp`}
              </span>
              <span
                className={`weekly-trend trend-${trend}`}
                data-trend={trend}
                title={trendNote}
                aria-label={trendNote}
              >
                {trend === "up" ? (
                  <ArrowUpRight size={13} strokeWidth={2.5} aria-hidden="true" />
                ) : trend === "down" ? (
                  <ArrowDownRight size={13} strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                )}
                <span>{trendShort}</span>
              </span>
            </div>
          </div>
          <div className="bar-chart-wrap">
            <div
              className="bar-chart"
              role="img"
              aria-label={days
                .map(
                  (d) =>
                    `${dayLabel(d.day)}: ${d.minutes} phút`,
                )
                .join(", ")}
            >
              {days.map((d) => {
                const metGoal = d.minutes >= settings.dayGoal;
                return (
                  <div
                    className={`bar-column${metGoal ? " goal-met" : ""}`}
                    key={d.day}
                  >
                    <strong>{d.minutes}</strong>
                    <div className="bar-track">
                      <span
                        className="bar-goal-mark"
                        style={{ bottom: `${goalLineBottom}%` }}
                        aria-hidden="true"
                      />
                      <span
                        className="bar-fill"
                        style={{ height: `${(d.minutes / max) * 100}%` }}
                      />
                    </div>
                    <span>{dayLabel(d.day)}</span>
                  </div>
                );
              })}
            </div>
            <div className="chart-goal-caption">
              <span className="chart-goal-swatch" aria-hidden="true" />
              <span>
                {`Mục tiêu ngày: ${settings.dayGoal} phút`}
              </span>
            </div>
          </div>
          {!sessions.length && (
            <p className="chart-empty">
              Hoàn thành phiên tập trung đầu tiên để ghi nhận biểu đồ tuần.
            </p>
          )}
        </section>
      )}
      {gamified && recentMoods.length > 0 && (
        <section className="card mood-history-card">
          <div className="section-heading">
            <div>
              <h2>Điểm danh gần đây</h2>
            </div>
            <span className="muted">{buddy.progress.check_ins.length} ngày</span>
          </div>
          <div className="mood-history-row">
            {recentMoods.map((entry) => (
              <div className="mood-history-chip" key={entry.day}>
                <span className={`mood-face ${entry.mood}`}>
                  {moodMap[entry.mood].emoji}
                </span>
                <div>
                  <strong>{moodMap[entry.mood].label}</strong>
                  <small>{entry.day.slice(5).replace("-", "/")}</small>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      {gamified && (
        <>
          <div className="section-heading standalone">
            <h2>Những dấu mốc đáng nhớ</h2>
            <Award size={22} />
          </div>
          <div className="achievement-grid">
            {buddy.progress.achievements.map((a, i) => (
              <div
                className={`card achievement ${a.earned ? "earned" : ""}`}
                key={a.id}
              >
                <span>
                  {i % 3 === 0 ? (
                    <Sprout size={29} />
                  ) : i % 3 === 1 ? (
                    <Flame size={29} />
                  ) : (
                    <Star size={29} />
                  )}
                </span>
                <h3>{a.title}</h3>
                <p>{a.description}</p>
                <small>{a.earned ? "Đã mở khóa" : "Đang chờ bạn khám phá"}</small>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function SettingsModal({
  buddy,
  beta,
  dark,
  onTheme,
  close,
}: {
  buddy: Buddy;
  beta: BetaFlags;
  dark: boolean;
  onTheme: () => void;
  close: () => void;
}) {
  const appearance = useAppearance();
  const [name, setName] = useState(buddy.progress.profile.display_name);
  const [savedName, setSavedName] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  // Good news steps aside after a moment; a problem stays until something else is tried.
  useEffect(() => {
    if (!message || failed) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message, failed]);
  const [connection, setConnection] = useState<CloudCheck | null>(null);
  const [checkingCloud, setCheckingCloud] = useState(false);
  const connectionInProgress = useRef(false);
  const reconnectCloud = async () => {
    if (connectionInProgress.current) return;
    connectionInProgress.current = true;
    setCheckingCloud(true);
    try {
      const result = await checkSupabaseConnection({
        checkAi: true,
        repairGuest: true,
      });
      setConnection(result);
      buddy.setCloudConnected(result.serverReachable);
    } finally {
      connectionInProgress.current = false;
      setCheckingCloud(false);
    }
  };
  const run = async (fn: () => Promise<unknown>, text: string) => {
    setBusy(true);
    setMessage("");
    setFailed(false);
    try {
      await fn();
      setMessage(text);
    } catch (e) {
      setFailed(true);
      setMessage(e instanceof Error ? e.message : "Chưa hoàn tất. Bạn thử lại nhé.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Cài đặt" close={close}>
      <form
        noValidate
        className="st-name"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            const wanted = name.trim();
            await buddy.savePreferences({ ...buddy.progress.profile, display_name: wanted });
            setSavedName(wanted);
          }, "Đã lưu biệt danh.");
        }}
      >
        <NameLabel name={name} saved={savedName !== null && savedName === name.trim()} />
        <label htmlFor="nickname">Biệt danh của em</label>
        <div>
          <input
            id="nickname"
            className="ui-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={3}
            maxLength={24}
            required
            aria-describedby="nickname-hint"
            placeholder="Ví dụ: Minh Anh 8A"
          />
          <button className="ui-btn" disabled={busy || name.trim().length < 3}>
            Lưu biệt danh
          </button>
        </div>
        <p id="nickname-hint">Từ 3 đến 24 ký tự. Em không cần dùng tên thật.</p>
      </form>

      <div className="st-look">
        <div>
          <SunMoon size={21} aria-hidden="true" />
          <span>Nền trang</span>
          <Segmented
            label="Nền trang"
            value={dark ? "dark" : "light"}
            options={[
              { id: "light", label: "Sáng" },
              { id: "dark", label: "Tối" },
            ]}
            onChange={(next) => {
              if ((next === "dark") !== dark) onTheme();
            }}
          />
        </div>
        <div>
          <ALargeSmall size={22} aria-hidden="true" />
          <span>Cỡ chữ</span>
          <Segmented
            label="Cỡ chữ"
            value={appearance.fontScale}
            options={[
              { id: "compact", label: "Nhỏ" },
              { id: "normal", label: "Vừa" },
              { id: "large", label: "Lớn" },
            ]}
            onChange={(fontScale) => updateAppearance({ fontScale })}
          />
        </div>
        <div>
          <Waves size={21} aria-hidden="true" />
          <span>Chuyển động</span>
          <Segmented
            label="Chuyển động"
            value={appearance.motion === "off" || appearance.motion === "minimal" ? "less" : "full"}
            options={[
              { id: "full", label: "Đủ" },
              { id: "less", label: "Ít" },
            ]}
            onChange={(next) => updateAppearance({ motion: next === "less" ? "minimal" : "normal" })}
          />
        </div>
      </div>

      <div className="ui-folds">
        <Fold title="Trợ lý và kết nối mạng" icon={<Cloud size={21} />}>
          <div className="st-part">
            <p>
              {buddy.apiConfigured
                ? "Em hỏi trợ lý được ngay, không cần email hay đăng nhập."
                : "Trợ lý AI trên mạng chưa bật. Em vẫn dùng được các câu trả lời soạn sẵn."}
            </p>
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              disabled={busy || checkingCloud}
              onClick={() => {
                void reconnectCloud();
              }}
            >
              <RefreshCw size={17} className={checkingCloud ? "cloud-check-spinning" : undefined} />
              {checkingCloud ? "Đang kiểm tra…" : "Kiểm tra kết nối"}
            </button>
            {connection && (
              <div className="st-result" data-ok={connection.serverReachable || undefined} role="status">
                <strong>{connection.serverReachable ? "Đã kết nối" : "Chưa kết nối được"}</strong>
                <p>{cloudCheckText(connection)}</p>
              </div>
            )}
          </div>
        </Fold>
        <LocalBackup />
        <Fold title="Cập nhật ứng dụng" icon={<RefreshCw size={21} />}>
          <div className="st-part">
            <p>Mở một lần khi có mạng, sau đó em dùng được cả khi mất mạng. Cập nhật không làm mất dữ liệu đã lưu.</p>
            <button
              type="button"
              className="ui-btn"
              data-kind="line"
              disabled={busy}
              onClick={() => {
                void run(async () => {
                  if (!("serviceWorker" in navigator))
                    throw new Error("Trình duyệt này chưa hỗ trợ dùng khi mất mạng.");
                  const registration = await navigator.serviceWorker.getRegistration();
                  if (!registration)
                    throw new Error("Trang chưa được lưu trên máy. Em tải lại trang khi có mạng nhé.");
                  await registration.update();
                }, "Đã kiểm tra. Nếu có bản mới, trang sẽ hỏi em trước khi tải lại.");
              }}
            >
              Kiểm tra cập nhật
            </button>
          </div>
        </Fold>
        <Fold title="Phím tắt" icon={<Keyboard size={21} />}>
          <div className="st-part">
            <ul className="st-keys">
              {beta.focusTimer && (
                <>
                  <li>
                    <kbd>Space</kbd> <span>Bắt đầu hoặc tạm dừng đồng hồ tập trung</span>
                  </li>
                  <li>
                    <kbd>F</kbd> <span>Mở hoặc thoát chế độ toàn màn hình</span>
                  </li>
                </>
              )}
              <li>
                <kbd>Esc</kbd> <span>Đóng hộp thoại hoặc trình đơn</span>
              </li>
            </ul>
          </div>
        </Fold>
        <Fold title="Dành cho người điều hành" icon={<ShieldCheck size={21} />}>
          <div className="st-part">
            <p>Học sinh không cần phần này: em vào phòng thảo luận được ngay, không phải đăng nhập.</p>
            {!buddy.cloudConfigured ? (
              <p>
                Trang chưa nối máy chủ. Trong GitHub: Settings → Secrets and variables → Actions → Variables, đặt
                VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY rồi triển khai lại Pages. Không đưa khóa service_role
                vào mã giao diện.
              </p>
            ) : buddy.userEmail ? (
              <>
                <p>
                  Đang đăng nhập: <strong>{buddy.userEmail}</strong>
                </p>
                <button
                  type="button"
                  className="ui-btn"
                  data-kind="line"
                  disabled={busy}
                  onClick={() => void run(buddy.signOut, "Đã đăng xuất trên thiết bị này.")}
                >
                  Đăng xuất trên thiết bị này
                </button>
              </>
            ) : (
              <form
                className="st-mail"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!email.trim() || busy) return;
                  void run(
                    () => buddy.signIn(email),
                    "Kiểm tra hộp thư và mở liên kết trên trình duyệt này để xác minh.",
                  );
                }}
              >
                <label htmlFor="room-email">Email người điều hành</label>
                <input
                  id="room-email"
                  className="ui-input"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  aria-describedby="room-email-info"
                  placeholder="ban@example.com"
                  onChange={(e) => setEmail(e.target.value)}
                />
                <p id="room-email-info">Máy chủ chỉ gửi được vài thư mỗi giờ. Chưa thấy thư thì đợi một lát rồi thử lại.</p>
                <button type="submit" className="ui-btn" data-kind="line" disabled={busy || !email.trim()}>
                  Gửi liên kết đăng nhập
                </button>
              </form>
            )}
          </div>
        </Fold>
        <BetaSettings />
      </div>
      {message && (
        <p className="st-msg" data-bad={failed || undefined} role="status">
          {message}
        </p>
      )}
    </Modal>
  );
}

function ChatModal({
  buddy,
  plannerOnly,
  close,
}: {
  buddy: Buddy;
  /** Only the report's "Cứu trợ tập trung" use: plan and break tasks down. */
  plannerOnly: boolean;
  close: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <Modal
      title="Hỏi trợ lý"
      close={close}
      wide
    >
      <Suspense fallback={<PageLoading small>Đang mở trò chuyện…</PageLoading>}>
        <Assistant
          configured={buddy.apiConfigured}
          profile={buddy.progress.profile}
          plannerOnly={plannerOnly}
          currentPath={location.pathname}
          onNavigate={(route) => {
            close();
            navigate(route);
          }}
        />
      </Suspense>
    </Modal>
  );
}
export default App;
