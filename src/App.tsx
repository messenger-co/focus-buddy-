import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCheck, Clock3, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Modal from "./ui/Modal";
import PageLoading from "./ui/PageLoading";
import { useLivePictures, useRestAway, useSkipFar } from "./ui/live";
import { useSlowLoops } from "./foundation/slowClock";
import { usePageSigns } from "./foundation/pageSigns";
import { flipPalette, usePageTurn, usePressLight, useStage } from "./ui/stage";
import { readFocusSettings } from "./focus3/settings";
import { playChime } from "./focus3/useAmbience";
import { notifyTimeUp } from "./focus3/alerts";
import { FULL_VIEW_GRACE_MS, useFullView } from "./focus3/fullView";
import {
  clockText,
  elapsedMs,
  faceMs,
  latestBreak,
  MINUTE,
  plannedMs,
  studyReward,
  tabTitleForFocus,
  type FocusPlan,
} from "./focus3/model";
import { useBuddy, type Buddy } from "./state";
import ParentDoor from "./account/ParentDoor";
import { readPass, writePass } from "./account/pass";
import type { Role } from "./account/server";
import { startAnew } from "./account/session";
import { GuestDoor } from "./account/guest";
import { GUEST, guestHasWork, layOut, openToGuests, readOwner } from "./account/shelf";
import Welcome, { WELCOME_EXIT_MS } from "./account/Welcome";
import { SAMPLE_PATH, sampleRole, type SampleRole } from "./sample/role";
import { CARE_PATH } from "./care/care";
import { CareContext } from "./care/context";
import { CaseContext, caseDone } from "./case/done";
import { CASE_PATH } from "./case/path";
import { COMPANIONS, type CompanionColor, type CompanionKind, type Mood } from "./data";
import { DURATION, ms, useExitPresence } from "./foundation/motionTokens";
import { isDarkTheme, palette, type ThemeId } from "./foundation/themes";
import { useAppearance } from "./foundation/appearance";
import { useAutoReveal } from "./foundation/autoReveal";
import { usePointerFx } from "./foundation/pointerFx";
import { displayName, hasNickname } from "./foundation/language";
import { ReaderContext, ShowingContext } from "./foundation/reader";
import Boundary from "./foundation/Boundary";
import MotionScope from "./foundation/MotionScope";
import { applyMotion } from "./foundation/systemMotion";
import SiteStatus from "./foundation/SiteStatus";
import Drift from "./shell/Drift";
import SiteFooter from "./shell/SiteFooter";
import SiteHeader from "./shell/SiteHeader";
import SiteMenu from "./shell/SiteMenu";
import TabBar from "./shell/TabBar";
import { NotFound, StudentsOnly, TeachersOnly } from "./shell/LostPage";
import { FOR_STUDENTS, menuSections, navEntriesFor, pageTitle, STUDENT_ONLY, type Who } from "./shell/nav";
import { isTour, TOUR_EXIT_MS } from "./tour/path";
import "./shell/shell.css";
import GoldenWays from "./golden/GoldenWays";
import { FAMILY_GOLDEN_PATH, GOLDEN_PREFIX, GOLDEN_TASK_PATH, isPaperTask } from "./golden/prefix";
import { CLASS_SCAN_PATH } from "./research/paths";
import { LETTER_PATH, NIGHT_FEED_PATH, URGE_SOS_PATH } from "./feed/paths";
import { BOARD_PATH } from "./streak/paths";
import { useDay } from "./streak/useDay";
import { MyClasses } from "./work/classes";
import { MANAGE_PATH, useManager } from "./site/line";
import SiteLine from "./site/SiteLine";
import { useAttentionHeld } from "./ui/attention";
import { countPcTime, usePcTime } from "./screentime/pcTime";
import { TEACHER_PATH } from "./teacher/teacher";
import BedtimeNudge from "./feed/BedtimeNudge";
import { SELF_TIMED_CAP_MINUTES } from "./golden/supports";
import { useStayAwake } from "./foundation/awake";
import { useTeaches } from "./teacher/trusted";
import { DOORS_PATH, SessionsContext, wholeEnds } from "./doors/doors";
import AwayCard from "./focus3/AwayCard";
import { missingTime, noteStart } from "./focus3/trueTime";
import { useSitting } from "./together/useSitting";
import { useAway } from "./focus3/useAway";
import { startAppTimeCounter } from "./foundation/appTime";
import { atWork, GOLDEN_FLOW_EVENT } from "./golden/stage";
import { allowBeta, useBeta } from "./foundation/beta";
import { BetaGate } from "./foundation/BetaControls";
import {
  Assistant,
  BoardPage,
  BuddyStudio,
  CarePage,
  CasePage,
  Challenges,
  ClassScanPage,
  DetoxPage,
  Discussion,
  DoorsPage,
  FamilyGoldenPage,
  FamilyPage,
  fetchPage,
  FloatingBuddy,
  FocusPage,
  Games,
  GamifiedHome,
  GoldenFocus,
  GoldenHub,
  ManagePage,
  ManagerCard,
  LetterPage,
  LetterPop,
  NightFeed,
  MissionsPage,
  Music,
  ProgressExtras,
  ProgressReflection,
  ProjectPage,
  ResearchHome,
  ResearchPage,
  SampleBar,
  SampleDoor,
  SettingsPanel,
  STUDY_PATHS,
  TeacherPage,
  ThemeStudio,
  Tour,
  UrgeSOS,
  VoiceLab,
  World,
} from "./pages";

function voiceLabEnabled(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    return localStorage.getItem("focus-buddy-dev") === "1";
  } catch {
    return false;
  }
}
/** Pages that run edge to edge and set their own margins. */
const FULL_PAGES = new Set(["/gioi-thieu-du-an"]);
/** Pages that open on a night field, under the top bar. */
const NIGHT_PAGES = new Set(["/gioi-thieu-du-an"]);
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

/**
 * The frame every screen stands in, with its look, and who may come in: whoever has no account on
 * this device meets the start screen, at whichever address. Parents get the one page they need.
 */
function App() {
  const buddy = useBuddy();
  const appearance = useAppearance();
  const dark = isDarkTheme(buddy.progress.profile.theme);
  useEffect(() => {
    applyMotion(appearance.motion);
    document.documentElement.dataset.palette = dark ? "dark" : "light";
    document.documentElement.dataset.fontScale = appearance.fontScale;
    document.documentElement.dataset.fontStyle = appearance.fontStyle;
  }, [appearance.motion, appearance.fontScale, appearance.fontStyle, dark]);
  const frame = useRef<HTMLDivElement>(null);
  // Here and not in the site inside: that one is ready before this frame is, whenever both open at once.
  usePageSigns(frame);
  const { pathname } = useLocation();
  /** Let in as a guest. */
  const [pass, setPass] = useState(readPass);
  /** There was no room to put away what the last student here has saved, so no guest may come in. */
  const [noRoom, setNoRoom] = useState(false);
  /** Whose sign-in a page inside has led to. */
  const [asked, setAsked] = useState<Role | null>(null);
  // A guest never sees what somebody who has signed out has left lying here.
  /** A look round with made-up data, and through whose eyes. */
  const [sample] = useState(sampleRole);
  const locked = buddy.cloudConfigured && !buddy.student && !buddy.teacher && !(pass && openToGuests());
  const door = locked && pathname === FAMILY_GOLDEN_PATH;
  /** Somebody followed the link for visitors. With or without an account, it asks through whose eyes. */
  const visitors = !sample && pathname === SAMPLE_PATH;
  const welcome = useExitPresence(locked && !door && !visitors, WELCOME_EXIT_MS);
  /** What the start screen opens on: somebody who has been here before signs in, a newcomer makes an account. */
  const first = useMemo(() => {
    const owner = locked ? readOwner() : null;
    const role: Role = asked ?? (owner?.role === "teacher" ? "teacher" : "student");
    return {
      role,
      mode: owner && owner.role !== "guest" ? ("in" as const) : ("up" as const),
      // Somebody who comes from inside has just been the guest; anybody else has to say that it was them.
      keep: owner?.role === "guest" && (asked !== null || guestHasWork()) ? asked !== null : null,
    };
  }, [locked, asked]);
  // Another screen is read from its top.
  const screen = visitors ? "visitors" : door ? "parents" : locked ? "start" : "site";
  const before = useRef(screen);
  useEffect(() => {
    if (before.current === screen) return;
    before.current = screen;
    document.documentElement.scrollTop = 0;
    if (screen === "start") return;
    setAsked(null);
    document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [screen]);
  const goAsGuest = () => {
    const laid = layOut(GUEST);
    setNoRoom(laid === "full");
    if (laid === "full") return;
    writePass(true);
    if (laid === "changed") startAnew();
    else setPass(true);
  };
  const [cannotVisit, setCannotVisit] = useState(false);
  /** Judges and visitors: the site with made-up data, in a store of its own. */
  const visit = async (role: SampleRole = "student") => {
    const { enterSample } = await import("./sample/moves");
    if (!(await enterSample(role, role === "teacher" ? TEACHER_PATH : "/"))) setCannotVisit(true);
  };
  const signIn = (role: Role) => {
    writePass(false);
    setAsked(role);
    setPass(false);
  };
  const studying = !locked && buddy.progress.focus_sessions.some((s) => s.status === "active");
  const showing = useTeaches(buddy.teacher?.id) || !buddy.cloudConfigured;
  useLayoutEffect(() => allowBeta(showing), [showing]);
  /** What the doors of the site count their keys by. */
  const ends = useMemo(() => wholeEnds(buddy.progress.focus_sessions), [buddy.progress.focus_sessions]);
  const { buddy_name, companion } = buddy.progress.profile;
  const buddyName = buddy_name.trim() || COMPANIONS.find((one) => one.id === companion)?.name || "Buddy";
  const care = useMemo(() => ({ name: buddyName, ends }), [buddyName, ends]);
  const parts = useMemo(() => caseDone(buddy.progress.focus_sessions), [buddy.progress.focus_sessions]);
  return (
    <MotionScope choice={appearance.motion}>
      <ReaderContext value={buddy.teacher ? "teacher" : "student"}>
      <ShowingContext value={showing}>
      <div
        ref={frame}
        data-theme={buddy.progress.profile.theme}
        data-palette={dark ? "dark" : "light"}
        data-motion={appearance.motion}
        data-backdrop={appearance.backdrop}
        data-font-scale={appearance.fontScale}
        data-font-style={appearance.fontStyle}
        data-sample={sample ?? undefined}
        style={
          palette(
            buddy.progress.profile.theme,
            appearance.accent,
          ) as CSSProperties
        }
        className={`app ${studying ? "focus-active" : ""}`}
      >
        {sample && (
          <Suspense fallback={null}>
            <SampleBar role={sample} busy={studying} />
          </Suspense>
        )}
        {visitors ? (
          <Suspense fallback={null}>
            <SampleDoor onEnter={visit} failed={cannotVisit} />
          </Suspense>
        ) : door ? (
          <ParentDoor />
        ) : (
          !locked && (
            <SessionsContext value={ends.length}>
              <CaseContext value={parts}>
                <CareContext value={care}>
                  <Site buddy={buddy} dark={dark} frame={frame} onSignIn={signIn} />
                </CareContext>
              </CaseContext>
            </SessionsContext>
          )
        )}
        {welcome && (
          <Welcome
            state={welcome}
            visit={() => visit()}
            notice={cannotVisit ? "Trình duyệt này đang chặn lưu dữ liệu nên chưa mở được bản xem thử. Bạn thử cửa sổ thường, hoặc trình duyệt khác." : noRoom ? "Trình duyệt này đã hết chỗ lưu nên khách chưa vào được. Em đăng nhập, hoặc dùng máy khác nhé." : buddy.error}
            first={first}
            onGuest={goAsGuest}
          />
        )}
        <SiteStatus quietOffline={welcome === "open" || sample !== null} />
      </div>
      </ShowingContext>
      </ReaderContext>
    </MotionScope>
  );
}

/** Everything behind the start screen. */
function Site({
  buddy,
  dark,
  frame,
  onSignIn,
}: {
  buddy: Buddy;
  dark: boolean;
  frame: RefObject<HTMLDivElement | null>;
  onSignIn: (role: Role) => void;
}) {
  const beta = useBeta();
  const { student, teacher } = buddy;
  /** A student without an account. Whoever wants to be a teacher here has to sign in. */
  const guest = buddy.cloudConfigured && !student && !teacher;
  const who: Who = student || guest ? "student" : teacher ? "teacher" : "visitor";
  const navEntries = useMemo(() => navEntriesFor(beta, who), [beta, who]);
  const appearance = useAppearance();
  const lastLightTheme = useRef<ThemeId>("meadow");
  const lastDarkTheme = useRef<ThemeId>("charcoal");
  useEffect(() => {
    if (dark) lastDarkTheme.current = buddy.progress.profile.theme;
    else lastLightTheme.current = buddy.progress.profile.theme;
  }, [dark, buddy.progress.profile.theme]);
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
      if (at < STUDY_PATHS.length)
        waiting = window.requestIdleCallback(() => {
          void fetchPage(STUDY_PATHS[at]).then(() => fetchNext(at + 1));
        });
    };
    const start = window.setTimeout(() => fetchNext(0), 2500);
    return () => {
      window.clearTimeout(start);
      window.cancelIdleCallback(waiting);
    };
  }, []);
  // A finger or pointer on its way to a link: its page starts coming before the press ends.
  useEffect(() => {
    const ahead = (event: Event) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href*='#/']") : null;
      if (link) void fetchPage(link.hash.slice(1).replace(/[?#].*$/, ""));
    };
    const kinds = ["pointerover", "pointerdown", "focusin"] as const;
    kinds.forEach((kind) => document.addEventListener(kind, ahead, { passive: true }));
    return () => kinds.forEach((kind) => document.removeEventListener(kind, ahead));
  }, []);
  usePressLight();
  usePointerFx(!playRoute && appearance.motion !== "off" && appearance.motion !== "minimal");
  const [settings, setSettings] = useState(false);
  // A link inside the dialog leads to a page: the dialog makes way for it.
  useEffect(() => setSettings(false), [location.pathname]);
  const [chat, setChat] = useState(false);
  const [sleepy, setSleepy] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [goldenWorkStage, setGoldenWorkStage] = useState(atWork);
  useEffect(() => {
    const syncGolden = () => setGoldenWorkStage(atWork());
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
  // How long the computer is in use, once the student has allowed it. It counts on every page.
  const pcWanted = usePcTime().choice === "on" && who !== "teacher";
  useEffect(() => {
    if (!pcWanted) return;
    const stop = new AbortController();
    void countPcTime(stop.signal);
    return () => stop.abort();
  }, [pcWanted]);
  const buddySuppressed =
    goldenActive ||
    (location.pathname.startsWith("/tap-trung-vang") && goldenWorkStage);
  // The page only plays by itself while nobody is working or playing a game on it.
  const lively = !playRoute && !active && !buddySuppressed;
  useLivePictures(routeView, location.pathname, lively);
  useRestAway(frame, location.pathname);
  useSkipFar(frame, location.pathname);
  useSlowLoops(frame);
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
  /** What a class would find out about: going somewhere else while the clock runs, and putting the clock of the device forward. */
  const watched = who === "student" && !sampleRole();
  const away = useAway(active, watched);
  useEffect(() => {
    if (watched && active && Date.now() - Date.parse(active.started_at) < 5000) noteStart(active.id);
  }, [watched, active?.id]);
  const ending = useRef("");
  const rung = useRef("");
  useEffect(() => {
    if (!active || active.paused_at || active.mode === "stopwatch" || remaining > 0) return;
    if (completed.current === active.id || ending.current === active.id) return;
    // Ring and notify from the app shell, so the alert works on any page, and for somebody who is still away.
    const ring = () => {
      if (rung.current === active.id) return;
      rung.current = active.id;
      const alerts = readFocusSettings();
      if (alerts.chime) {
        playChime(alerts.volume, 3);
        // Android phones also shake, for one whose sound is off.
        navigator.vibrate?.([500, 250, 500, 250, 500]);
      }
      if (alerts.notify)
        notifyTimeUp(
          "Hết giờ tập trung",
          "Bạn đã hoàn thành phiên học. Đến giờ nghỉ một chút rồi!",
        );
    };
    const end = () => {
      completed.current = active.id;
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
    };
    if (!watched) {
      ring();
      return end();
    }
    ending.current = active.id;
    void missingTime(active).then((missing) => {
      ending.current = "";
      if (missing) return void act(() => buddy.retimeFocus(active.id, missing), "Giờ trên máy vừa bị đổi. Đồng hồ đếm tiếp phần còn thiếu.");
      ring();
      // Whoever was away says first what they did; the answer brings this back here.
      if (!away.waits()) end();
    });
  }, [active?.id, remaining, away.gone]);
  // The 20-minute countdown counts only in full screen. Whoever leaves it early, by Escape, another
  // page or a reload, has not done the session.
  const fullView = useFullView();
  // Its bell can only ring while the page is awake. A session the student times has none.
  useStayAwake(Boolean(active && !active.paused_at && active.mode !== "stopwatch"));
  const heldFull = useRef("");
  const timeLeft = remaining > 0;
  useEffect(() => {
    if (!active?.full || !timeLeft) return;
    if (fullView) {
      heldFull.current = active.id;
      return;
    }
    const wait = heldFull.current === active.id ? 0 : Math.max(0, Date.parse(active.started_at) + FULL_VIEW_GRACE_MS - Date.now());
    const timer = window.setTimeout(
      () => {
        // A phone that slept through the end wakes up out of full screen, before this page has looked at the time: that session is whole.
        if (faceMs(active, Date.now()) <= 0) return;
        void act(() => buddy.cancelFocus(), "Đã thoát toàn màn hình nên phiên này không được tính.");
      },
      wait,
    );
    return () => window.clearTimeout(timer);
    // The clock ticks every second; only these change whether the session still holds.
  }, [active?.id, active?.full, fullView, timeLeft]);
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
  /** The nickname from the settings; without one, the name the account was made with. */
  const nickname = buddy.progress.profile.display_name;
  const name = hasNickname(nickname) ? nickname : (student?.name ?? (teacher ? "thầy cô" : displayName(nickname)));
  const manager = useManager();
  const sections = useMemo(() => menuSections(beta, who, manager), [beta, who, manager]);
  const { day, letters, refresh, markOpened } = useDay(student);
  const myClasses = (student && day?.classes) || null;
  useSitting(buddy.progress.focus_sessions, Boolean(myClasses?.length));
  // A letter waits until nothing else has the student's attention: a session, a game, a dialog, the start screen going up.
  const [settled, setSettled] = useState(false);
  const inSession = Boolean(active);
  useEffect(() => {
    setSettled(false);
    if (inSession) return;
    // At the end of a session its answer comes up first.
    const timer = window.setTimeout(() => setSettled(true), WELCOME_EXIT_MS + 500);
    return () => window.clearTimeout(timer);
  }, [inSession]);
  const reading = useAttentionHeld();
  const free = settled && !reading && !active && !buddySuppressed && !playRoute && !menu && !settings && !chat && !tour;
  /** The way back to the start screen, for a guest. */
  const door = useRef(onSignIn);
  door.current = onSignIn;
  const signIn = useMemo(() => (guest ? () => door.current("student") : null), [guest]);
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
    <>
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
      {lively && <Drift />}
      {drawer && (
        <SiteMenu
          state={drawer}
          sections={sections}
          student={student}
          teacher={teacher}
          onSignIn={signIn}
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
          name={name}
          student={student}
          teacher={teacher}
          streak={day?.days ?? null}
          onSignIn={signIn}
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
          {buddy.error && (
            <div className="inline-notice error" role="alert">
              {buddy.error}
            </div>
          )}
          {manager && location.pathname === "/" && (
            <Suspense fallback={null}>
              <ManagerCard />
            </Suspense>
          )}
          <BedtimeNudge now={now} hidden={who === "teacher" || Boolean(active) || FULL_PAGES.has(location.pathname)} />
          {who === "teacher" && FOR_STUDENTS.includes(location.pathname) && (
            <p className="sh-note">Trang này viết cho học sinh, nên “em” ở đây là học sinh. Thầy cô xem được mọi phần.</p>
          )}
          <Boundary key={location.pathname}>
            <GuestDoor value={signIn}>
            <MyClasses value={myClasses}>
            <div className="route-view" ref={routeView}>
            {who === "teacher" && STUDENT_ONLY.includes(location.pathname) ? (
              <StudentsOnly />
            ) : (
            <Routes location={location}>
              <Route path={SAMPLE_PATH} element={<Navigate to="/" replace />} />
              <Route
                path={`${DOORS_PATH}/:id?`}
                element={
                  <Suspense fallback={<PageLoading>Đang mở bảy cánh cửa…</PageLoading>}>
                    <DoorsPage />
                  </Suspense>
                }
              />
              <Route
                path={MANAGE_PATH}
                element={
                  <Suspense fallback={<PageLoading>Đang mở trang quản lý…</PageLoading>}>
                    <ManagePage />
                  </Suspense>
                }
              />
              <Route
                path={CARE_PATH}
                element={
                  <Suspense fallback={<PageLoading>Đang mở phòng của Buddy…</PageLoading>}>
                    <CarePage buddy={buddy} />
                  </Suspense>
                }
              />
              <Route
                path={CASE_PATH}
                element={
                  <Suspense fallback={<PageLoading>Đang mở hồ sơ…</PageLoading>}>
                    <CasePage />
                  </Suspense>
                }
              />
              <Route
                path="/"
                element={
                  <Suspense fallback={<PageLoading>Đang mở trang chủ…</PageLoading>}>
                    {who === "teacher" ? (
                      <Navigate to={TEACHER_PATH} replace />
                    ) : beta.gamifiedHome ? (
                      <GamifiedHome
                        buddy={buddy}
                        now={now}
                        sleepy={sleepy}
                        setSleepy={setSleepy}
                        busy={busy}
                        // Without the free timer (a beta page), focus actions lead to the golden 20 minutes.
                        start={beta.focusTimer ? startWithPlan : () => navigate("/tap-trung-vang")}
                        focusTimer={beta.focusTimer}
                        checkIn={checkIn}
                        remaining={remaining}
                        openChat={() => setChat(true)}
                      />
                    ) : (
                      <ResearchHome
                        name={name}
                        forStudent={who === "student"}
                        onSignIn={signIn}
                        day={day}
                        onDayChanged={refresh}
                        now={now}
                        sessions={buddy.progress.focus_sessions}
                        look={buddy.progress.profile}
                        goldenRunning={goldenActive}
                        openChat={() => setChat(true)}
                      />
                    )}
                  </Suspense>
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
                    <Suspense fallback={<PageLoading>Đang mở nhiệm vụ…</PageLoading>}>
                      <MissionsPage buddy={buddy} busy={busy} />
                    </Suspense>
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
                    // The seven weeks and the record belong to a student.
                    lead={
                      who !== "teacher" && (
                        <Suspense fallback={null}>
                          <GoldenHub sessions={buddy.progress.focus_sessions} now={now} />
                        </Suspense>
                      )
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
                    {who === "student" ? <TeachersOnly onSignIn={guest ? () => onSignIn("teacher") : undefined} /> : <ClassScanPage teacher={teacher} known={buddy.accountKnown} />}
                  </Suspense>
                }
              />
              <Route
                path={BOARD_PATH}
                element={
                  <Suspense fallback={<PageLoading>Đang mở bảng xếp hạng…</PageLoading>}>
                    <BoardPage student={student} teacher={teacher} day={day} now={now} onChanged={refresh} onSignIn={signIn} />
                  </Suspense>
                }
              />
              <Route
                path={TEACHER_PATH}
                element={
                  <Suspense fallback={<PageLoading>Đang mở góc thầy cô…</PageLoading>}>
                    <TeacherPage
                      teacher={teacher}
                      student={student}
                      known={buddy.accountKnown}
                      onSignIn={buddy.cloudConfigured ? () => onSignIn("teacher") : null}
                      onSignOut={buddy.signOut}
                    />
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
                path={NIGHT_FEED_PATH}
                element={
                  <Suspense fallback={<PageLoading>Đang mở một đêm làm bảng tin…</PageLoading>}>
                    <NightFeed />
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
                  <Suspense fallback={<PageLoading>Đang mở tiến trình…</PageLoading>}>
                    <ProgressReflection now={now} clock={buddy.progress.focus_sessions} />
                    {(beta.focusTimer || beta.gamifiedHome) && <ProgressExtras buddy={buddy} now={now} beta={beta} />}
                  </Suspense>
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
            )}
            </div>
            </MyClasses>
            </GuestDoor>
          </Boundary>
        </main>
        <SiteFooter
          sections={sections}
          guide={who !== "teacher"}
          online={buddy.cloudConnected || buddy.mode === "online"}
          onStorage={openSettings}
        />
      </div>
      <TabBar done={sessionDone} teacher={who === "teacher"} />
      <AnimatePresence>
      {toast && (
        <m.div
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
        </m.div>
      )}
      </AnimatePresence>
      <Suspense fallback={null}>
        <FloatingBuddy
          kind={buddy.progress.profile.companion as CompanionKind}
          color={buddy.progress.profile.color as CompanionColor}
          accessory={buddy.progress.profile.accessory}
          buddyName={buddy.progress.profile.buddy_name}
          caring={who !== "teacher"}
          // On the page of the room Buddy is at home, not at the edge of the screen.
          suppressed={buddySuppressed || location.pathname === CARE_PATH}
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
      <SiteLine page={location.pathname} account={student?.id ?? teacher?.id ?? null} session={inSession} free={free} onClasses={refresh} />
      {letters.length > 0 && free && (
        <Suspense fallback={null}>
          <LetterPop letter={letters[0]} more={letters.length - 1} onDone={markOpened} />
        </Suspense>
      )}
      {away.gone !== null && active && (
        <AwayCard
          ms={away.gone}
          over={remaining <= 0}
          stayed={away.clear}
          went={() => {
            void act(() => buddy.cancelFocus(), "Cảm ơn em đã nói thật. Phiên này không được tính, em làm lại phiên khác nhé.");
            away.clear();
          }}
        />
      )}
      {settings && (
        <Modal title="Cài đặt" close={() => setSettings(false)}>
          <Suspense fallback={<PageLoading small>Đang mở cài đặt…</PageLoading>}>
            <SettingsPanel buddy={buddy} beta={beta} dark={dark} onTheme={toggleTheme} onSignIn={() => onSignIn("student")} day={day} onDayChanged={refresh} />
          </Suspense>
        </Modal>
      )}
      {chat && (
        <Modal title="Hỏi trợ lý" close={() => setChat(false)} wide>
          <Suspense fallback={<PageLoading small>Đang mở trò chuyện…</PageLoading>}>
            <Assistant
              configured={buddy.apiConfigured}
              profile={buddy.progress.profile}
              // Only the report's "Cứu trợ tập trung" use: plan and break tasks down.
              plannerOnly={!beta.tutorModes}
              currentPath={location.pathname}
              onNavigate={(route) => {
                setChat(false);
                navigate(route);
              }}
            />
          </Suspense>
        </Modal>
      )}
    </>
  );
}
export default App;
