/**
 * Buddy 2.0 — Floating Clippy-style Expressive Focus Coach.
 *
 * Features:
 * - GPU-composited Motion x/y positioning (zero CSS left/top transition conflicts)
 * - Smooth parabolic arc trajectories for jumps & flights
 * - Articulated fixed-length AnimatedBuddySvg synced with authoritative state machine
 * - Paper-reading animation running concurrently with Groq gpt-oss-120b coach request
 * - Animal Crossing / Undertale-inspired Web Audio API dialogue blips (ZERO TTS!)
 * - "Giọng nói của Buddy", on by default: ElevenLabs audio streamed from the buddy-voice
 *   Edge Function (never browser speech synthesis); blips remain the default and fallback
 * - Opt-in local context intelligence with transparent privacy controls
 * - Complete suppression during active Golden Focus sessions
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import {
  ArrowRight,
  EyeOff,
  Minimize2,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { BuddyAccessory, CompanionColor, CompanionKind } from "../data";
import { CRITERIA, readResearch } from "../research/store";
import { summarizeJournal } from "../golden/select";
import { readFlow } from "../golden/flow";
import { supportsToday } from "../golden/supports";
import { vietnamDay } from "../state";
import { findTask, kindOf, textOf } from "../golden/taskBank";
import { afterFrame } from "../foundation/afterFrame";
import { CareBar, CareRow } from "../care/CareBar";
import AnimatedBuddySvg from "./AnimatedBuddySvg";
import { PAPER_PHASE_MS } from "./rig";
import {
  buildSpeechPlan,
  buddyBlipSynth,
  type DialogueSpeed,
} from "./blipAudio";
import {
  askBuddyCoach,
  localReactionReply,
  replySourceLabel,
  type BuddyCoachAnimation,
  type BuddyCoachReply,
  type BuddyConversationTurn,
} from "./coachApi";
import {
  appendContextEvent,
  buildMinimalContextSummary,
  describeRoute,
  evaluateLocalContext,
  readBuddyPrefs,
  writeBuddyPrefs,
  type BuddyPrefs,
  type LocalCoachingAction,
} from "./contextEvents";
import {
  INITIAL_SNAPSHOT,
  transitionBuddy,
  type BuddyExpression,
  type BuddyMachineSnapshot,
  type BuddyState,
} from "./stateMachine";
import { PREVIEW_TEXT } from "../../supabase/functions/buddy-voice/voices.ts";
import { toSpokenVietnamese } from "./voice/speechText";
import { buddyVoice, type SpeakHandle } from "./voice/voicePlayer";
import { useVoicePrefs, voiceCharacter, voiceForCharacter } from "./voice/voicePrefs";
import { VoiceSettings, type VoiceUiState } from "./voice/VoiceSettings";
import { textUnder } from "./textUnder";
import { TOUR_PATH } from "../tour/path";
import "./buddy2.css";

export interface FloatingBuddyProps {
  kind: CompanionKind;
  color: CompanionColor;
  accessory?: BuddyAccessory;
  /** A student takes care of Buddy: the bar under it, and the way to its room. */
  caring?: boolean;
  buddyName?: string;
  /** True during active Golden Focus sessions (or full-screen focus zen). */
  suppressed?: boolean;
  /** Number of completed study sessions for context awareness. */
  completedSessionsCount?: number;
  /** Count of completed exercises/tasks to detect completions. */
  completedTasksCount?: number;
  /** Count of cancelled sessions to detect interruptions. */
  cancelledSessionsCount?: number;
  /** Callback to open the main 120B AI Tutor modal when Buddy redirects complex tutoring. */
  onOpenMainChat?: () => void;
  /** Optional reduced motion override from app appearance settings. */
  reducedMotion?: boolean;
}

interface ActiveDialogue {
  fullText: string;
  shownText: string;
  expression: BuddyExpression;
  action?: LocalCoachingAction;
  note?: string;
  /** Where a reply to the student came from ("AI trả lời · …" or "Câu soạn sẵn · …"). */
  source?: string;
  done: boolean;
}

/** Options for one spoken line. */
interface SpeakOptions {
  action?: LocalCoachingAction;
  animation?: BuddyCoachAnimation;
  note?: string;
  source?: string;
  openBubble?: boolean;
  point?: "left" | "right" | "up" | "down";
  /** The Vietnamese twin of an English line: the AI voice speaks only Vietnamese. */
  speech?: string;
  /** Prewritten text with nothing personal: its audio may be kept across visits. */
  shareable?: boolean;
  /** Use the AI voice even when "Tự động đọc phản hồi" is off (the "Phát lại" button). */
  forceVoice?: boolean;
}

const VOICE_UNAVAILABLE = "Giọng nói AI tạm thời không khả dụng";

const AVATAR_SIZE_DESKTOP = 104;
// Laptops: the page column comes close to the window's edge, so Buddy is smaller and
// stands nearer to it, beside the text rather than on it.
const AVATAR_SIZE_LAPTOP = 84;
const LAPTOP_MAX_WIDTH = 1440;
const AVATAR_SIZE_MOBILE = 74;
// From this width the page column (1120 px) leaves a margin that Buddy can stand in.
const ROOMY_WIDTH = 1270;
// Phones: how much of a tucked Buddy stays on screen, and how far the page must scroll
// before Buddy tucks away (a small nudge is not reading yet).
const TUCK_VISIBLE_PX = 28;
const TUCK_AFTER_SCROLL_PX = 40;

function getViewportSize() {
  if (typeof window === "undefined") return { width: 1280, height: 800 };
  return {
    width: window.visualViewport?.width ?? window.innerWidth,
    height: window.visualViewport?.height ?? window.innerHeight,
  };
}

function clampPosition(
  x: number,
  y: number,
  avatarSize: number,
  vw: number,
  vh: number,
): { x: number; y: number } {
  const padX = vw <= 480 ? 8 : vw < LAPTOP_MAX_WIDTH ? 10 : 14;
  const topMin = vw <= 760 ? 96 : 112;
  const bottomPad = vw <= 480 ? 14 : 20;
  return {
    x: Math.max(padX, Math.min(vw - avatarSize - padX, Math.round(x))),
    y: Math.max(topMin, Math.min(vh - avatarSize - bottomPad, Math.round(y))),
  };
}

/** Session flag: the standing "tap me" hint has already been shown. */
const HINT_SEEN_KEY = "fb-buddy-hint-seen";

export default function FloatingBuddy({
  kind,
  color,
  accessory = "none",
  caring = false,
  buddyName,
  suppressed = false,
  completedSessionsCount = 0,
  completedTasksCount = 0,
  cancelledSessionsCount = 0,
  onOpenMainChat,
  reducedMotion: reducedMotionProp = false,
}: FloatingBuddyProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const systemReduced = useReducedMotionConfig();
  const reduced = Boolean(reducedMotionProp || systemReduced);

  const [prefs, setPrefsState] = useState<BuddyPrefs>(() => readBuddyPrefs());
  // AI voice. Muting Buddy silences the voice and the blips alike.
  const voicePrefs = useVoicePrefs();
  const voiceOn = voicePrefs.enabled && !prefs.muted;
  const voicePrefsRef = useRef(voicePrefs);
  voicePrefsRef.current = voicePrefs;
  const [viewport, setViewport] = useState(getViewportSize);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  // A phone held sideways is wide, but its bubble has no room to stand over or under Buddy either.
  const isMobile = viewport.width <= 760 || viewport.height <= 480;
  const isLaptop = !isMobile && viewport.width < LAPTOP_MAX_WIDTH;
  const avatarSize = isMobile ? AVATAR_SIZE_MOBILE : isLaptop ? AVATAR_SIZE_LAPTOP : AVATAR_SIZE_DESKTOP;

  const [machine, setMachine] = useState<BuddyMachineSnapshot>(() => ({
    ...INITIAL_SNAPSHOT,
    state: suppressed
      ? "hidden"
      : prefs.enabled
        ? prefs.minimized
          ? "peeking"
          : "flying_in"
        : "hidden",
    expression: prefs.minimized ? "curious" : "happy",
  }));

  const machineRef = useRef(machine);
  machineRef.current = machine;

  const [bubbleOpen, setBubbleOpen] = useState(false);
  // The standing "tap me" hint sits over the page content, so it shows for a
  // few seconds after load and then goes (on a phone also once the student
  // scrolls). The timer, not the CSS fade, removes it, so it also goes when
  // reduced motion turns the fade off; it waits for the 360 ms fade to finish.
  // It shows once per browser session, not again on every page load.
  const [hintGone, setHintGone] = useState(() => {
    try {
      return sessionStorage.getItem(HINT_SEEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (hintGone) return;
    const hide = () => {
      setHintGone(true);
      try {
        sessionStorage.setItem(HINT_SEEN_KEY, "1");
      } catch {
        /* Storage blocked: the hint simply shows again next load. */
      }
    };
    const timer = window.setTimeout(hide, isMobile ? 6400 : 10400);
    if (isMobile) window.addEventListener("scroll", hide, { passive: true, capture: true, once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", hide, { capture: true });
    };
  }, [isMobile, hintGone]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [mouthOpen, setMouthOpen] = useState(false);
  const [mouthVariant, setMouthVariant] = useState<0 | 1 | 2>(1);
  const [dialogue, setDialogue] = useState<ActiveDialogue | null>(null);
  const [unreadPulse, setUnreadPulse] = useState(false);


  // Dragging refs
  const containerRef = useRef<HTMLDivElement>(null);
  // Mobile sheet host: the themed app shell (it carries the palette variables), outside
  // Buddy's transformed root so position:fixed resolves against the viewport.
  const [sheetHost, setSheetHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const root = containerRef.current;
    setSheetHost(root?.closest<HTMLElement>(".app") ?? root?.parentElement ?? document.body);
  }, []);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  // When the last drag ended: the click a mouse fires right after a drag is ignored, while a
  // later tap still opens the bubble (touch drags fire no click at all).
  const dragEndedAtRef = useRef(Number.NEGATIVE_INFINITY);
  const [dragging, setDragging] = useState(false);

  // Timers & request cancellation refs
  const speechTimerRef = useRef<number | null>(null);
  const seqTimersRef = useRef<number[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const idleSleepTimerRef = useRef<number | null>(null);
  const lastSuggestionIdRef = useRef<string>("");
  const lastSuggestionAtRef = useRef<number>(0);
  const prevTasksRef = useRef(completedTasksCount);
  const prevCancelledRef = useRef(cancelledSessionsCount);
  const recentTurnsRef = useRef<BuddyConversationTurn[]>([]);

  // AI voice: the line being spoken, its animation frame, the preparation blips and the
  // last spoken line (for "Phát lại").
  const voiceRef = useRef<SpeakHandle | null>(null);
  const voiceFrameRef = useRef<number | null>(null);
  const prepTimerRef = useRef<number | null>(null);
  const voiceRevealRef = useRef(false);
  const lastVoiceLineRef = useRef<{
    rawText: string;
    expression: BuddyExpression;
    options?: SpeakOptions;
  } | null>(null);
  const [canReplayVoice, setCanReplayVoice] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceUiState>("idle");
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  /** True once a bubble has said that the AI voice is not available. */
  const voiceNoteShownRef = useRef(false);

  const updatePrefs = useCallback((patch: (old: BuddyPrefs) => BuddyPrefs) => {
    setPrefsState((old) => {
      const next = patch(old);
      writeBuddyPrefs(next);
      return next;
    });
  }, []);

  // Sync audio synthesizer volume & mute with stored preferences
  useEffect(() => {
    buddyBlipSynth.setMuted(prefs.muted);
    buddyBlipSynth.setVolume(prefs.volume);
  }, [prefs.muted, prefs.volume]);

  // The voice volume only changes the gain: nothing is made again.
  useEffect(() => {
    buddyVoice.setVolume(voicePrefs.volume);
  }, [voicePrefs.volume]);

  /** Stops the AI voice at once: audio, its request, the mouth loop and the preparation blips. */
  const stopVoice = useCallback(() => {
    voiceRef.current?.cancel();
    voiceRef.current = null;
    if (voiceFrameRef.current !== null) {
      cancelAnimationFrame(voiceFrameRef.current);
      voiceFrameRef.current = null;
    }
    if (prepTimerRef.current !== null) {
      window.clearTimeout(prepTimerRef.current);
      prepTimerRef.current = null;
    }
    setVoiceState((state) => (state === "preparing" || state === "speaking" ? "idle" : state));
  }, []);

  /** Starts audio after a tap; the voice's audio is only unlocked while it is turned on. */
  const unlockAudio = useCallback(() => {
    buddyBlipSynth.unlock();
    if (voicePrefsRef.current.enabled) buddyVoice.unlock();
  }, []);

  const clearSpeechTimers = useCallback(() => {
    stopVoice();
    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    setMouthOpen(false);
    buddyBlipSynth.stopAll();
  }, [stopVoice]);

  /** Moves Buddy's mouth with the loudness of the voice until the line settles. */
  const runMouthLoop = useCallback((handle: SpeakHandle, onFrame?: () => boolean) => {
    const frame = () => {
      if (voiceRef.current !== handle) return;
      if (onFrame && !onFrame()) return;
      const level = buddyVoice.level();
      setMouthOpen(level > 0.1);
      setMouthVariant(level > 0.55 ? 2 : level > 0.25 ? 1 : 0);
      voiceFrameRef.current = requestAnimationFrame(frame);
    };
    voiceFrameRef.current = requestAnimationFrame(frame);
  }, []);

  const clearSequenceTimers = useCallback(() => {
    for (const id of seqTimersRef.current) {
      window.clearTimeout(id);
    }
    seqTimersRef.current = [];
  }, []);

  const scheduleSeq = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      seqTimersRef.current = seqTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    seqTimersRef.current.push(id);
    return id;
  }, []);

  const setBuddyState = useCallback(
    (
      nextState: BuddyState,
      opts?: Parameters<typeof transitionBuddy>[2],
    ): BuddyMachineSnapshot => {
      const next = transitionBuddy(machineRef.current, nextState, opts);
      machineRef.current = next;
      setMachine(next);
      return next;
    },
    [],
  );

  // Viewport & virtual keyboard resize tracking
  useEffect(() => {
    const syncViewport = () => {
      const vv = window.visualViewport;
      const nextW = vv?.width ?? window.innerWidth;
      const nextH = vv?.height ?? window.innerHeight;
      setViewport({ width: nextW, height: nextH });
      const kb = vv
        ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))
        : 0;
      setKeyboardOffset(kb > 60 ? kb : 0);
    };
    syncViewport();
    window.addEventListener("resize", syncViewport);
    window.visualViewport?.addEventListener("resize", syncViewport);
    window.visualViewport?.addEventListener("scroll", syncViewport);
    return () => {
      window.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("scroll", syncViewport);
    };
  }, []);

  // Compute clamped home position (default bottom-right corner)
  const position = useMemo(() => {
    const fallbackX = viewport.width - avatarSize - (isMobile || isLaptop ? 10 : 22);
    const fallbackY = viewport.height - avatarSize - (isMobile ? 16 : 24);
    const rawX = prefs.position?.x ?? fallbackX;
    const rawY = prefs.position?.y ?? fallbackY;
    return clampPosition(
      rawX,
      rawY,
      avatarSize,
      viewport.width,
      viewport.height,
    );
  }, [prefs.position, viewport.width, viewport.height, avatarSize, isMobile]);

  const isNavEggActive =
    machine.state === "jumping_to_nav" ||
    machine.state === "grabbing_nav" ||
    machine.state === "dragging_nav" ||
    machine.state === "returning_from_nav";

  // Phones, and any window too narrow to have a margin beside the page: once the student
  // scrolls, they are reading, so Buddy tucks into the screen edge
  // (narrower than the minimized peek, and not saved) and stays there until tapped. Dragging
  // Buddy also brings it back; the next scroll tucks it again.
  const [tucked, setTucked] = useState(false);
  const canTuck = viewport.width < ROOMY_WIDTH && prefs.enabled && !prefs.minimized && !suppressed;
  const isTucked = tucked && canTuck && !bubbleOpen && !dragging && !isNavEggActive;
  const tuckedRef = useRef(isTucked);
  tuckedRef.current = isTucked;
  useEffect(() => {
    if (!canTuck || tucked || bubbleOpen) return;
    // Vertical scroll travel since Buddy last came back, per scroller (the page is `document`).
    const lastTop = new WeakMap<object, number>([[document, window.scrollY]]);
    let travel = 0;
    const onScroll = (event: Event) => {
      const el = event.target instanceof Element ? event.target : null;
      const top = el ? el.scrollTop : window.scrollY;
      const before = lastTop.get(el ?? document);
      lastTop.set(el ?? document, top);
      if (before === undefined) return;
      travel += Math.abs(top - before);
      if (travel >= TUCK_AFTER_SCROLL_PX) setTucked(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", onScroll, { capture: true });
  }, [canTuck, tucked, bubbleOpen]);

  const peekEdge = prefs.position?.snappedEdge ?? "right";
  const displaySize = prefs.minimized || isTucked
    ? Math.round(avatarSize * 0.78)
    : avatarSize;

  // Authoritative GPU-composited screen coordinates (zero CSS left/top conflicts!)
  const targetHomeX = prefs.minimized
    ? peekEdge === "right"
      ? viewport.width - Math.round(displaySize * 0.66)
      : -Math.round(displaySize * 0.34)
    : isTucked
      ? peekEdge === "right"
        ? viewport.width - TUCK_VISIBLE_PX
        : TUCK_VISIBLE_PX - displaySize
      : position.x;

  // Where Buddy rests when nothing else moves it: its corner, or the edge peek when minimized.
  // A tucked Buddy is smaller and keeps its bottom edge where it was.
  const restingHomeY = prefs.minimized
    ? Math.min(Math.max(120, position.y), viewport.height - 92)
    : Math.max(88, position.y - keyboardOffset) + (avatarSize - displaySize);

  // Controls that must stay reachable (marked data-buddy-avoid, e.g. the discussion composer
  // and the notices stacked on it): when one reaches Buddy's resting spot, Buddy rises just
  // above the whole stack, and settles back once it moves away.
  const [avoidLift, setAvoidLift] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const left = targetHomeX;
    const right = targetHomeX + displaySize;
    const floor = restingHomeY + displaySize + 8;
    /** The controls that stand in Buddy's column, at or above its spot; only these are measured. */
    const near = new Set<Element>();
    const measure = () => {
      const zones = Array.from(near, (el) => el.getBoundingClientRect()).filter(
        (r) => r.width > 0 && r.height > 0 && r.left < right && r.right > left,
      );
      // Rising above one zone can land Buddy on the next one up, so repeat until clear.
      let top = restingHomeY;
      for (let pass = 0; pass <= zones.length; pass += 1) {
        const hit = zones.find((r) => r.top < top + displaySize + 8 && r.bottom > top);
        if (!hit) break;
        top = hit.top - 8 - displaySize;
      }
      const next = Math.max(0, Math.round(restingHomeY - top));
      setAvoidLift((old) => (next === 0 || Math.abs(old - next) > 2 ? next : old));
    };
    const measured = afterFrame(measure);
    // The browser itself tells which controls come into the column, so that a scroll with none
    // of them near costs nothing.
    const column =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(
            (entries) => {
              for (const { target, isIntersecting } of entries) near[isIntersecting ? "add" : "delete"](target);
              measured.ask();
            },
            {
              rootMargin: [0, right - window.innerWidth, floor - window.innerHeight, -left]
                .map((side) => `${Math.round(side)}px`)
                .join(" "),
            },
          )
        : null;
    let known = new Set<Element>();
    const gather = () => {
      const found = new Set<Element>(document.querySelectorAll("[data-buddy-avoid]"));
      for (const el of known)
        if (!found.has(el)) {
          column?.unobserve(el);
          near.delete(el);
          measured.ask();
        }
      for (const el of found)
        if (!known.has(el)) {
          if (column) column.observe(el);
          else near.add(el);
          measured.ask();
        }
      known = found;
    };
    gather();
    measured.ask();
    const follow = () => {
      if (near.size) measured.ask();
    };
    window.addEventListener("scroll", follow, { passive: true, capture: true });
    window.addEventListener("resize", measured.ask);
    const observer = new MutationObserver(() => {
      gather();
      follow();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      measured.stop();
      column?.disconnect();
      window.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", measured.ask);
      observer.disconnect();
    };
  }, [targetHomeX, restingHomeY, displaySize, viewport.width, viewport.height, location.pathname]);

  // Some pages change what they show without a new address (the next question, the result). Each
  // change is a new arrival for Buddy; a ticking clock only rewrites its own text and is not one.
  const [pageTurn, setPageTurn] = useState(0);
  useEffect(() => {
    const page = document.querySelector("main");
    if (!canTuck || !page) return;
    let timer = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPageTurn((n) => n + 1), 250);
    });
    observer.observe(page, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [canTuck, location.pathname]);

  // On arrival, before any scroll, Buddy may stand on a line of the page: it then steps into the
  // edge at once. Looked at once per arrival, after the "tap me" hint has had its turn, so a Buddy
  // the student has called back or dragged somewhere stays there.
  const lookedAt = useRef("");
  useEffect(() => {
    if (!canTuck || tucked || bubbleOpen || dragging || !hintGone || machine.state !== "idle") return;
    const arrival = `${location.pathname} ${pageTurn}`;
    if (lookedAt.current === arrival) return;
    const timer = window.setTimeout(() => {
      lookedAt.current = arrival;
      const top = restingHomeY - avoidLift;
      // The drawing leaves a little air round Buddy, so a line that only touches the frame is fine.
      const air = 6;
      if (textUnder({ left: position.x + air, top: top + air, right: position.x + avatarSize - air, bottom: top + avatarSize - air }))
        setTucked(true);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [canTuck, tucked, bubbleOpen, dragging, hintGone, machine.state, location.pathname, pageTurn, restingHomeY, avoidLift, position.x, avatarSize]);

  // Entrance landing settle: flying_in -> waving -> idle
  useEffect(() => {
    if (suppressed || !prefs.enabled) return;
    if (machine.state !== "flying_in") return;
    const epoch = machine.epoch;
    const t1 = scheduleSeq(() => {
      const m = setBuddyState("waving", { expectedEpoch: epoch });
      scheduleSeq(() => {
        setBuddyState("idle", { expectedEpoch: m.epoch });
      }, reduced ? 180 : 1050);
    }, reduced ? 100 : 580);
    return () => window.clearTimeout(t1);
  }, [
    machine.state,
    machine.epoch,
    suppressed,
    prefs.enabled,
    reduced,
    scheduleSeq,
    setBuddyState,
  ]);

  // Sleep after extended calm idle (120s without interaction)
  useEffect(() => {
    if (idleSleepTimerRef.current !== null) {
      window.clearTimeout(idleSleepTimerRef.current);
      idleSleepTimerRef.current = null;
    }
    if (
      suppressed ||
      !prefs.enabled ||
      prefs.minimized ||
      bubbleOpen
    ) {
      return;
    }
    if (machine.state !== "idle") return;
    const epoch = machine.epoch;
    idleSleepTimerRef.current = window.setTimeout(() => {
      setBuddyState("sleeping", { expectedEpoch: epoch });
    }, 120_000);
    return () => {
      if (idleSleepTimerRef.current !== null) {
        window.clearTimeout(idleSleepTimerRef.current);
      }
    };
  }, [
    machine.state,
    machine.epoch,
    suppressed,
    prefs.enabled,
    prefs.minimized,
    bubbleOpen,
    setBuddyState,
  ]);

  // Golden Focus / full-screen focus suppression: completely silent & hidden
  useEffect(() => {
    if (suppressed) {
      clearSpeechTimers();
      clearSequenceTimers();
      abortRef.current?.abort();
      setBubbleOpen(false);
      setSettingsOpen(false);
      setBuddyState("hidden", { force: true });
    } else if (prefs.enabled && machineRef.current.state === "hidden") {
      setBuddyState(prefs.minimized ? "peeking" : "flying_in", { force: true });
    }
  }, [
    suppressed,
    prefs.enabled,
    prefs.minimized,
    clearSpeechTimers,
    clearSequenceTimers,
    setBuddyState,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearSpeechTimers();
      clearSequenceTimers();
      abortRef.current?.abort();
      buddyBlipSynth.stopAll();
    };
  }, [clearSpeechTimers, clearSequenceTimers]);

  // Character-by-character typewriter + synchronized Web Audio dialogue blips, or, with
  // "Giọng nói của Buddy" on, the ElevenLabs voice with the text revealed as it is spoken.
  const speakDialogue = useCallback(
    (rawText: string, expression: BuddyExpression, options?: SpeakOptions) => {
      clearSpeechTimers();
      const speed: DialogueSpeed = prefs.speed;
      // NFC keeps Vietnamese letters as single characters, matching the speech plan's steps.
      const text = rawText.normalize("NFC");
      const steps = buildSpeechPlan(text, expression, speed);

      const resolveSettledState = (): BuddyState => {
        if (options?.point) return "pointing";
        if (options?.animation) return options.animation;
        if (expression === "happy") return "happy";
        if (expression === "confused") return "confused";
        if (expression === "curious") return "curious";
        if (expression === "surprised") return "surprised";
        if (expression === "nervous") return "nervous";
        if (expression === "relieved") return "peeking_relieved";
        return "idle";
      };

      const pointDir =
        options?.point ??
        (options?.animation === "pointing" ? "up" : undefined);

      if (options?.openBubble !== false) {
        setBubbleOpen(true);
      }

      // The AI voice speaks Vietnamese only: an English line uses its Vietnamese twin and
      // stays on blips when it has none. The screen always keeps the full original text.
      const spokenSource = text;
      const spoken = spokenSource ? toSpokenVietnamese(spokenSource).text : "";
      if (voicePrefs.enabled && spoken) {
        lastVoiceLineRef.current = { rawText, expression, options };
        setCanReplayVoice(true);
      }
      const useVoice = Boolean(
        voiceOn && spoken && (voicePrefs.autoSpeak || options?.forceVoice),
      );
      const instant = speed === "instant" || steps.length === 0;

      const showInstantly = (epochOpts: { force: true } | { expectedEpoch: number }) => {
        setDialogue({
          fullText: text,
          shownText: text,
          expression,
          action: options?.action,
          note: options?.note,
          source: options?.source,
          done: true,
        });
        const m = setBuddyState(resolveSettledState(), {
          expression,
          pointDirection: pointDir,
          ...epochOpts,
        });
        scheduleSeq(() => {
          setBuddyState("idle", { expectedEpoch: m.epoch });
        }, 2100);
      };

      const settle = (epoch: number) => {
        setMouthOpen(false);
        setDialogue((cur) =>
          cur ? { ...cur, shownText: text, done: true } : cur,
        );
        const settleState = resolveSettledState();
        const m = setBuddyState(settleState, {
          expression,
          pointDirection: pointDir,
          expectedEpoch: epoch,
        });
        scheduleSeq(() => {
          setBuddyState("idle", { expectedEpoch: m.epoch });
        }, 1850);
      };

      /** The original blip typewriter, from step `from` (0, or where the voice stopped). */
      const runBlips = (from: number) => {
        const talkingSnap = setBuddyState("talking", {
          expression,
          pointDirection: pointDir,
          force: true,
        });
        const talkEpoch = talkingSnap.epoch;

        let index = from;
        let built = steps
          .slice(0, from)
          .map((step) => step.char)
          .join("");

        const tick = () => {
          if (machineRef.current.epoch !== talkEpoch) return;
          if (index >= steps.length) {
            settle(talkEpoch);
            return;
          }

          const step = steps[index++];
          built += step.char;
          setDialogue((cur) => (cur ? { ...cur, shownText: built } : cur));
          setMouthOpen(step.mouthOpen);
          setMouthVariant(step.mouthVariant);

          if (step.speak) {
            buddyBlipSynth.playBlip(expression, step.vowel, step.pitchRatio, {
              consonant: step.consonant,
              glide: step.glide,
              accent: step.accent,
              length: step.length,
              spanMs: step.spanMs,
              phraseEnd: step.phraseEnd,
            });
          }

          speechTimerRef.current = window.setTimeout(tick, step.delayMs);
        };

        tick();
      };

      if (!useVoice) {
        if (instant) {
          showInstantly({ force: true });
          return;
        }
        setDialogue({
          fullText: text,
          shownText: "",
          expression,
          action: options?.action,
          note: options?.note,
          source: options?.source,
          done: false,
        });
        runBlips(0);
        return;
      }

      // Preparing the voice: a thinking face and a few soft "m-hm" blips until audio starts.
      setDialogue({
        fullText: text,
        shownText: instant ? text : "",
        expression,
        action: options?.action,
        note: options?.note,
        source: options?.source,
        done: false,
      });
      let epoch = setBuddyState("idle", {
        expression: "thinking",
        pointDirection: pointDir,
        force: true,
      }).epoch;
      setVoiceState("preparing");
      setVoiceNotice(null);
      voiceRevealRef.current = instant;
      let prepCount = 0;
      const prepBlip = () => {
        prepTimerRef.current = null;
        if (machineRef.current.epoch !== epoch) return;
        buddyBlipSynth.playCue("prep");
        if (++prepCount < 6) prepTimerRef.current = window.setTimeout(prepBlip, 560);
      };
      prepBlip();

      let shownSteps = 0;
      const prefixOf = (count: number) =>
        steps
          .slice(0, count)
          .map((step) => step.char)
          .join("");

      const handle = buddyVoice.speak(
        {
          text: spoken,
          character: voiceCharacter(kind),
          voiceId: voiceForCharacter(kind, voicePrefs),
          speed: voicePrefs.speed,
          purpose: options?.source ? "reply" : "line",
          // Digits may be the student's own numbers: such lines are kept in memory only.
          shareable: Boolean(options?.shareable) && !/\d/.test(text),
          asked: Boolean(options?.forceVoice),
        },
        {
          onStart: () => {
            if (prepTimerRef.current !== null) {
              window.clearTimeout(prepTimerRef.current);
              prepTimerRef.current = null;
            }
            // Never blips and speech together.
            buddyBlipSynth.stopAll();
            epoch = setBuddyState("talking", {
              expression,
              pointDirection: pointDir,
              force: true,
            }).epoch;
            setVoiceState("speaking");
            runMouthLoop(handle, () => {
              if (machineRef.current.epoch !== epoch) {
                // Something else took Buddy over (a drag, a new line): stop speaking.
                stopVoice();
                setMouthOpen(false);
                setDialogue((cur) =>
                  cur ? { ...cur, shownText: cur.fullText, done: true } : cur,
                );
                return false;
              }
              if (!voiceRevealRef.current) {
                const { played, total } = handle.progress();
                const next = Math.min(
                  steps.length,
                  Math.round((steps.length * played) / Math.max(total, 0.001)),
                );
                if (next > shownSteps) {
                  shownSteps = next;
                  const shown = prefixOf(next);
                  setDialogue((cur) => (cur ? { ...cur, shownText: shown } : cur));
                }
              }
              return true;
            });
          },
          onEnd: () => {
            if (voiceRef.current !== handle) return;
            stopVoice();
            setVoiceState("idle");
            settle(epoch);
          },
          onError: (failure) => {
            if (voiceRef.current !== handle) return;
            stopVoice();
            setMouthOpen(false);
            // The voice is on for everyone, so its absence is told once a visit, or whenever
            // the student asked to hear the line; the settings always say why.
            const tell = !failure.quiet && (Boolean(options?.forceVoice) || !voiceNoteShownRef.current);
            const addNote = () =>
              setDialogue((cur) =>
                cur
                  ? { ...cur, note: cur.note ? `${cur.note} · ${VOICE_UNAVAILABLE}` : VOICE_UNAVAILABLE }
                  : cur,
              );
            if (failure.quiet) {
              setVoiceState("idle");
            } else {
              setVoiceState("unavailable");
              setVoiceNotice(failure.message);
            }
            if (tell) voiceNoteShownRef.current = true;
            // A subtle note under the line, then the original blips carry on.
            if (tell) addNote();
            if (instant || voiceRevealRef.current) {
              showInstantly({ force: true });
              if (tell) addNote();
            } else {
              runBlips(shownSteps);
            }
          },
        },
      );
      voiceRef.current = handle;
    },
    [
      prefs.speed,
      clearSpeechTimers,
      setBuddyState,
      scheduleSeq,
      voiceOn,
      voicePrefs,
      kind,
      runMouthLoop,
      stopVoice,
    ],
  );

  const revealDialogueNow = useCallback(() => {
    if (!dialogue || dialogue.done) return;
    if (voiceRef.current) {
      // The voice keeps speaking; only the text is shown in full.
      voiceRevealRef.current = true;
      setDialogue((cur) => (cur ? { ...cur, shownText: cur.fullText } : cur));
      return;
    }
    clearSpeechTimers();
    setDialogue((cur) =>
      cur ? { ...cur, shownText: cur.fullText, done: true } : cur,
    );
    setBuddyState("idle", { expression: dialogue.expression, force: true });
  }, [dialogue, clearSpeechTimers, setBuddyState]);

  // Mute, turning the AI voice off or switching character stops speech at once; the
  // line stays on screen in full.
  useEffect(() => {
    if (!voiceRef.current) return;
    stopVoice();
    setMouthOpen(false);
    setDialogue((cur) =>
      cur && !cur.done ? { ...cur, shownText: cur.fullText, done: true } : cur,
    );
    setBuddyState("idle", { force: true });
  }, [voiceOn, kind, stopVoice, setBuddyState]);

  /** "Nghe thử": the fixed preview line in the chosen voice (cached, so repeats are free). */
  const previewVoice = useCallback(
    (voiceId: string) => {
      buddyVoice.unlock();
      clearSpeechTimers();
      setVoiceNotice(null);
      setVoiceState("preparing");
      const handle = buddyVoice.speak(
        {
          text: PREVIEW_TEXT,
          character: voiceCharacter(kind),
          voiceId,
          speed: voicePrefsRef.current.speed,
          purpose: "preview",
          shareable: true,
          asked: true,
        },
        {
          onStart: () => {
            setVoiceState("speaking");
            setBuddyState("talking", { expression: "happy", force: true });
            runMouthLoop(handle);
          },
          onEnd: () => {
            if (voiceRef.current !== handle) return;
            stopVoice();
            setMouthOpen(false);
            setVoiceState("idle");
            setBuddyState("idle", { expression: "happy", force: true });
          },
          onError: (failure) => {
            if (voiceRef.current !== handle) return;
            stopVoice();
            setMouthOpen(false);
            setVoiceState(failure.quiet ? "idle" : "unavailable");
            setVoiceNotice(failure.quiet ? null : failure.message);
            setBuddyState("idle", { force: true });
          },
        },
      );
      voiceRef.current = handle;
    },
    [kind, clearSpeechTimers, runMouthLoop, stopVoice, setBuddyState],
  );

  /** "Phát lại": the last line again; finished audio replays without a new request. */
  const replayVoice = useCallback(() => {
    const line = lastVoiceLineRef.current;
    if (!line) return;
    buddyVoice.unlock();
    speakDialogue(line.rawText, line.expression, { ...line.options, forceVoice: true });
  }, [speakDialogue]);

  /** "Dừng phát": silence now and show the whole line. */
  const stopVoiceNow = useCallback(() => {
    if (!voiceRef.current) return;
    stopVoice();
    setMouthOpen(false);
    buddyBlipSynth.stopAll();
    setDialogue((cur) =>
      cur && !cur.done ? { ...cur, shownText: cur.fullText, done: true } : cur,
    );
    setBuddyState("idle", { force: true });
  }, [stopVoice, setBuddyState]);

  // Context-aware local observer (strictly opt-in, zero API calls!)
  useEffect(() => {
    if (suppressed || !prefs.enabled || !prefs.contextAware) return;
    const route = describeRoute(location.pathname);

    let nextHistory = prefs.history;
    const lastVisit = nextHistory.at(-1);
    const shouldRecordVisit =
      !lastVisit ||
      lastVisit.route !== route.route ||
      Date.now() - lastVisit.at > 4_000;

    if (shouldRecordVisit) {
      nextHistory = appendContextEvent(nextHistory, {
        kind: "route_visit",
        route: route.route,
        label: route.labelVi,
      });
      updatePrefs((old) => ({ ...old, history: nextHistory }));
    }

    const justCompletedTask = completedTasksCount > prevTasksRef.current;
    prevTasksRef.current = completedTasksCount;

    const interruptedSession = cancelledSessionsCount > prevCancelledRef.current;
    prevCancelledRef.current = cancelledSessionsCount;

    const research = readResearch();
    const journalSum = summarizeJournal(research.usage, research.dayRatings);
    const goldenFlow = readFlow();

    const suggestion = evaluateLocalContext({
      pathname: location.pathname,
      history: nextHistory,
      goldenStage: location.pathname.startsWith("/tap-trung-vang")
        ? goldenFlow.stage
        : undefined,
      goldenReminder: supportsToday(
        goldenFlow.since,
        research.golden.map((g) => g.date),
        goldenFlow.supportOverrides,
        vietnamDay(Date.now()),
      ).supports.reminder,
      completedSessionsCount,
      interruptedSession,
      justCompletedTask,
      journalDistractionShare:
        journalSum && journalSum.entries > 0
          ? journalSum.distractedStudyLogs / journalSum.entries
          : null,
    });

    if (!suggestion) return;
    const now = Date.now();
    if (
      suggestion.id === lastSuggestionIdRef.current &&
      now - lastSuggestionAtRef.current < 45_000
    ) {
      return;
    }
    if (machineRef.current.busy) return;

    lastSuggestionIdRef.current = suggestion.id;
    lastSuggestionAtRef.current = now;

    // Minimized or tucked away while the student reads: the tip waits behind the "!" badge.
    if (prefs.minimized || tuckedRef.current) {
      setUnreadPulse(true);
      setDialogue({
        fullText: suggestion.message,
        shownText: suggestion.message,
        expression: suggestion.expression,
        action: suggestion.action,
        done: true,
      });
      return;
    }

    if (bubbleOpen) {
      speakDialogue(suggestion.message, suggestion.expression, {
        action: suggestion.action,
        point: suggestion.point,
        shareable: true,
      });
    } else {
      setUnreadPulse(true);
      setBuddyState(suggestion.point ? "pointing" : "curious", {
        expression: suggestion.expression,
        pointDirection: suggestion.point ?? "up",
      });
      setDialogue({
        fullText: suggestion.message,
        shownText: suggestion.message,
        expression: suggestion.expression,
        action: suggestion.action,
        done: true,
      });
      scheduleSeq(() => {
        setBuddyState("idle");
      }, 2200);
    }
  }, [
    location.pathname,
    completedTasksCount,
    cancelledSessionsCount,
    completedSessionsCount,
    suppressed,
    prefs.enabled,
    prefs.contextAware,
    prefs.minimized,
    bubbleOpen,
    updatePrefs,
    speakDialogue,
    setBuddyState,
    scheduleSeq,
  ]);

  // Local simple reaction fast path + Paper-reading animation concurrent with Groq gpt-oss-120b request
  const submitMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || suppressed) return;

      unlockAudio();

      // Cancel any in-flight request, arc, or speech cleanly (handles rapid consecutive messages)
      clearSpeechTimers();
      clearSequenceTimers();
      abortRef.current?.abort();
  
      setInputValue("");
      setBubbleOpen(true);
      setSettingsOpen(false);
      setUnreadPulse(false);

      // Build permitted learning context (respecting user's contextAware toggle)
      let contextSummary = buildMinimalContextSummary({
        pathname: location.pathname,
        completedSessionsCount,
        recentRouteCount: 0,
        includeLearningContext: false,
      });

      if (prefs.contextAware) {
        const research = readResearch();
        const latestAssessment = research.assessments.at(-1);
        const assessmentVals = latestAssessment
          ? Object.values(latestAssessment.scores)
          : [];
        const assessmentMean = assessmentVals.length
          ? assessmentVals.reduce((a, b) => a + b, 0) / assessmentVals.length
          : null;
        // Lowest of the five self-ratings (first in criteria order on a tie).
        const weakest = latestAssessment
          ? CRITERIA.reduce((low, c) =>
              latestAssessment.scores[c.id] < latestAssessment.scores[low.id] ? c : low,
            )
          : null;
        const journalSum = summarizeJournal(research.usage, research.dayRatings);
        const goldenFlow = readFlow();
        const onGolden = location.pathname.startsWith("/tap-trung-vang");
        // The task in progress, named from the task bank (never the student's own text).
        const goldenTask =
          onGolden && goldenFlow.stage !== "choose" ? findTask(goldenFlow.taskId) : undefined;
        const recent90s = prefs.history.filter(
          (e) => e.kind === "route_visit" && Date.now() - e.at <= 90_000,
        ).length;

        contextSummary = buildMinimalContextSummary({
          pathname: location.pathname,
          completedSessionsCount,
          completedTasksCount,
          cancelledSessionsCount,
          goldenStage: onGolden ? goldenFlow.stage : null,
          goldenTask: goldenTask
            ? `${textOf(goldenTask.title)} (${kindOf(goldenTask)})`
            : null,
          goldenTaskSteps: goldenTask ? goldenTask.steps.map(textOf).join(" ") : null,
          popcornIndexMean: assessmentMean,
          weakestSkill: weakest ? (weakest.vi) : null,
          journalSummaryText:
            journalSum && journalSum.entries > 0
              ? `${journalSum.entries} logs, ${journalSum.distractedStudyLogs} distracted study notes, ${journalSum.entertainmentShare}% entertainment`
              : null,
          recentRouteCount: recent90s,
          includeLearningContext: true,
        });
      }

      const recordConversation = (replyMessage: string) => {
        recentTurnsRef.current = [
          ...recentTurnsRef.current,
          { role: "user" as const, content: text.slice(0, 220) },
          { role: "assistant" as const, content: replyMessage.slice(0, 220) },
        ].slice(-6);
      };

      // Handle simple social reactions locally (instant, zero API calls, expressive pose)
      const instantLocal = localReactionReply(
        text,
        contextSummary,
        recentTurnsRef.current,
      );
      if (instantLocal) {
        // The same prewritten reply in Vietnamese, for the AI voice.
        const instantSpeech = undefined;
        recordConversation(instantLocal.message);
        speakDialogue(instantLocal.message, instantLocal.expression, {
          action: instantLocal.action,
          animation: instantLocal.animation,
          source: replySourceLabel(instantLocal),
          openBubble: true,
          speech: instantSpeech,
          shareable: true,
        });
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      // Step 1: Reach behind hip with short right arm & retrieve folded paper
      const startSnap = setBuddyState("reaching_paper", {
        expression: "curious",
        force: true,
      });
      const reqEpoch = startSnap.epoch;
      buddyBlipSynth.playPaperRustle("pull");

      setDialogue({
        fullText: "Đang xem ghi chú của bạn…",
        shownText: "Đang xem ghi chú của bạn…",
        expression: "thinking",
        done: false,
      });

      // Step 2: Unfold paper between both short paws -> Step 3: Hold close & scan lines while API runs.
      // Phase lengths follow the rig choreography: the paw reaches behind the hip and comes back
      // with the note, both paws lock onto its edges and open it, then Buddy reads.
      const reachMs = reduced ? 80 : PAPER_PHASE_MS.reach;
      const unfoldMs = reduced ? 90 : PAPER_PHASE_MS.unfold;
      const readingStartsAt = Date.now() + reachMs + unfoldMs;
      scheduleSeq(() => {
        if (machineRef.current.epoch !== reqEpoch) return;
        setBuddyState("unfolding_paper", {
          expression: "thinking",
          expectedEpoch: reqEpoch,
        });
        buddyBlipSynth.playPaperRustle("unfold");

        scheduleSeq(() => {
          if (machineRef.current.epoch !== reqEpoch) return;
          setBuddyState("reading_paper", {
            expression: "thinking",
            expectedEpoch: reqEpoch,
          });
          buddyBlipSynth.playCue("hmm");
        }, unfoldMs);
      }, reachMs);

      // Run AI coach request simultaneously with paper animation
      let reply: BuddyCoachReply;
      try {
        reply = await askBuddyCoach({
          question: text,
          contextSummary,
          recentConversation: recentTurnsRef.current,
          signal: controller.signal,
          character: kind,
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        reply = {
          expression: "confused",
          animation: "confused",
          message: "Mình chưa kết nối được máy chủ lúc này — thử bắt đầu ngay 20 phút tập trung ngoại tuyến nhé!",
          action: {
            label: "20 phút tập trung vàng",
            route: "/tap-trung-vang",
            kind: "start-golden",
          },
          source: "fallback",
          error: err instanceof Error ? err.message : undefined,
        };
      }

      if (controller.signal.aborted || machineRef.current.epoch !== reqEpoch) {
        return;
      }

      recordConversation(reply.message);

      // Fast replies still let Buddy open the note and glance over it; slow replies fold as
      // soon as they arrive.
      const minRead = reduced ? 80 : PAPER_PHASE_MS.minRead;
      const waitMore = Math.max(0, readingStartsAt + minRead - Date.now());

      scheduleSeq(() => {
        if (controller.signal.aborted || machineRef.current.epoch !== reqEpoch) {
          return;
        }
        // Step 4: Fold & tuck paper smoothly away
        setBuddyState("folding_paper", {
          expression: reply.error ? "confused" : reply.expression,
          expectedEpoch: reqEpoch,
        });
        buddyBlipSynth.playPaperRustle("fold");

        // Step 5: Speak concise reply with Web Audio blips & AI-selected animation
        scheduleSeq(() => {
          if (controller.signal.aborted || machineRef.current.epoch !== reqEpoch) {
            return;
          }
          speakDialogue(
            reply.message,
            reply.error ? "confused" : reply.expression,
            {
              action: reply.action,
              animation: reply.error ? "confused" : reply.animation,
              note: reply.error,
              source: replySourceLabel(reply),
              openBubble: true,
              speech: reply.speech,
              // The AI's words may echo the student's question: memory only.
              shareable: reply.source === "local" || reply.source === "fallback",
            },
          );
        }, reduced ? 90 : PAPER_PHASE_MS.foldAndTuck);
      }, waitMore);
    },
    [
      suppressed,
      prefs.contextAware,
      prefs.history,
      location.pathname,
      completedSessionsCount,
      completedTasksCount,
      cancelledSessionsCount,
      reduced,
      clearSpeechTimers,
      clearSequenceTimers,
      setBuddyState,
      scheduleSeq,
      speakDialogue,
      kind,
    ],
  );

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage(inputValue);
  };

  // Dragging handlers (pointer events work seamlessly for mouse + touch)
  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (
      machineRef.current.state === "jumping_to_nav" ||
      machineRef.current.state === "grabbing_nav" ||
      machineRef.current.state === "dragging_nav" ||
      machineRef.current.state === "returning_from_nav"
    ) {
      return;
    }
    unlockAudio();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: position.x,
      // Start from where Buddy is drawn: a lift (see avoidLift) is dropped while dragging.
      origY: position.y - avoidLift,
      moved: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setDragging(true);
      setTucked(false);
    }
    if (!drag.moved) return;
    const clamped = clampPosition(
      drag.origX + dx,
      drag.origY + dy,
      avatarSize,
      viewport.width,
      viewport.height,
    );
    updatePrefs((old) => ({
      ...old,
      position: {
        x: clamped.x,
        y: clamped.y,
        snappedEdge:
          clamped.x + avatarSize / 2 < viewport.width / 2 ? "left" : "right",
      },
    }));
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const wasDrag = drag.moved;
    dragRef.current = null;
    setDragging(false);

    if (wasDrag) {
      dragEndedAtRef.current = performance.now();
      if (isMobile) {
        const edge: "left" | "right" =
          position.x + avatarSize / 2 < viewport.width / 2 ? "left" : "right";
        const snappedX =
          edge === "left" ? 8 : Math.max(8, viewport.width - avatarSize - 8);
        updatePrefs((old) => ({
          ...old,
          position: { x: snappedX, y: position.y, snappedEdge: edge },
        }));
      }
    }
  };

  const handleCharacterClick = () => {
    if (performance.now() - dragEndedAtRef.current < 250) return;
    if (
      machineRef.current.state === "jumping_to_nav" ||
      machineRef.current.state === "grabbing_nav" ||
      machineRef.current.state === "dragging_nav" ||
      machineRef.current.state === "returning_from_nav"
    ) {
      return;
    }
    unlockAudio();
    setUnreadPulse(false);
    if (prefs.minimized || isTucked) {
      if (prefs.minimized) updatePrefs((old) => ({ ...old, minimized: false }));
      setTucked(false);
      setBuddyState("waving", { expression: "happy", force: true });
      setBubbleOpen(true);
      if (!dialogue) {
        speakDialogue(
          "Mình ở đây nè! Hỏi mình cách tập trung hoặc bắt đầu 20 phút vàng nhé.",
          "happy",
          {
            speech: "Mình ở đây nè! Hỏi mình cách tập trung hoặc bắt đầu 20 phút vàng nhé.",
            shareable: true,
          },
        );
      }
      return;
    }

    if (bubbleOpen) {
      // Closing the bubble cancels any pending reply: the request is aborted and the paper
      // choreography stops; the rig tucks the note away on its own way back to idle.
      setBubbleOpen(false);
      setSettingsOpen(false);
      clearSpeechTimers();
      clearSequenceTimers();
      abortRef.current?.abort();
        setBuddyState("idle", { force: true });
    } else {
      setBubbleOpen(true);
      if (machine.state === "sleeping") {
        speakDialogue(
          "Ơ, mình dậy rồi nè! Bạn định học môn gì tiếp theo?",
          "surprised",
          { speech: "Ơ, mình dậy rồi nè! Bạn định học môn gì tiếp theo?", shareable: true },
        );
      } else if (!dialogue) {
        speakDialogue(
          "Chào bạn! Cần gợi ý chống xao nhãng hay mở ngay 20 phút tập trung vàng nào?",
          "happy",
          {
            action: {
              label: "20 phút tập trung vàng",
              route: "/tap-trung-vang",
              kind: "start-golden",
            },
            speech:
              "Chào bạn! Cần gợi ý chống xao nhãng hay mở ngay 20 phút tập trung vàng nào?",
            shareable: true,
          },
        );
      } else {
        setBuddyState("waving", { expression: "happy" });
        scheduleSeq(() => setBuddyState("idle"), 850);
      }
    }
  };

  const handleMinimize = () => {
    clearSpeechTimers();
    clearSequenceTimers();
    abortRef.current?.abort();
    setBubbleOpen(false);
    setSettingsOpen(false);
    updatePrefs((old) => ({ ...old, minimized: true }));
    setBuddyState("peeking", { expression: "curious", force: true });
  };

  const handleDismiss = () => {
    clearSpeechTimers();
    clearSequenceTimers();
    abortRef.current?.abort();
    recentTurnsRef.current = [];
    setBubbleOpen(false);
    setSettingsOpen(false);
    const snap = setBuddyState("flying_out", {
      expression: "happy",
      force: true,
    });
    const outEpoch = snap.epoch;
    scheduleSeq(() => {
      if (machineRef.current.epoch !== outEpoch) return;
      updatePrefs((old) => ({ ...old, enabled: false, minimized: false }));
      setBuddyState("hidden", { force: true });
    }, reduced ? 80 : 400);
  };

  const handleWakeBuddy = () => {
    unlockAudio();
    updatePrefs((old) => ({ ...old, enabled: true, minimized: false }));
    setBuddyState("flying_in", { expression: "happy", force: true });
  };

  const handleActionClick = (action: LocalCoachingAction) => {
    unlockAudio();
    if (action.kind === "open-chat") {
      setBubbleOpen(false);
      onOpenMainChat?.();
      return;
    }
    if (action.route) {
      navigate(action.route);
      setBubbleOpen(false);
    }
  };

  if (suppressed) {
    return null;
  }

  if (!prefs.enabled) {
    return (
      <div className="b2-recall-wrap">
        <button
          type="button"
          className="b2-recall-btn"
          onClick={handleWakeBuddy}
          aria-label="Gọi Buddy trở lại"
        >
          <Sparkles size={15} aria-hidden="true" />
          <span>{buddyName || "Buddy"}</span>
        </button>
      </div>
    );
  }

  const bubbleAlign: "left" | "right" =
    position.x + avatarSize / 2 > viewport.width / 2 ? "right" : "left";
  const bubbleVertical: "above" | "below" =
    position.y < 290 && !isMobile ? "below" : "above";

  const quickPrompts = [
        "Làm sao tập trung khi học Ngữ văn?",
        "Cách tránh sao nhãng điện thoại?",
        "Mở trang Thử thách 20 phút",
      ];

  // Lifted clear of a data-buddy-avoid control, except mid-drag, where Buddy follows the finger.
  const targetHomeY =
    avoidLift && !dragging
      ? Math.max(prefs.minimized ? 120 : 88, restingHomeY - avoidLift)
      : restingHomeY;

  const rootMotion = (() => {
    if (machine.state === "flying_out" && !reduced) {
      return {
        animate: { x: targetHomeX + 52, y: targetHomeY - 56, opacity: 0 },
        transition: { duration: 0.38, ease: [0.4, 0, 1, 1] as const },
      };
    }
    return {
      animate: { x: targetHomeX, y: targetHomeY, opacity: 1 },
      transition:
        dragging || reduced
          ? { duration: 0 }
          : { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
    };
  })();

  // Mobile sheet: full width, directly above Buddy (or below when Buddy sits high up), and
  // never taller than the space it has. Desktop: the tail points at Buddy's head.
  // On a phone held sideways there is hardly any room under Buddy, whichever half it sits in.
  const sheetVertical: "above" | "below" =
    targetHomeY + displaySize / 2 > viewport.height / 2 || viewport.height - targetHomeY - displaySize < 230 ? "above" : "below";
  const bubbleStyle: CSSProperties = isMobile
    ? sheetVertical === "above"
      ? {
          bottom: Math.max(8, viewport.height - targetHomeY + 4),
          maxHeight: Math.max(180, targetHomeY - 4 - 12),
        }
      : {
          top: targetHomeY + displaySize + 4,
          maxHeight: Math.max(180, viewport.height - (targetHomeY + displaySize + 4) - 12),
        }
    : ({
        "--b2-tail-offset": `${Math.round(displaySize / 2 - 7)}px`,
      } as CSSProperties);

  // Speech bubble + compact input. On mobile it is portalled into the app shell: the root is
  // moved with a CSS transform, which would otherwise trap a position:fixed sheet in Buddy's box.
  const bubbleLayer = (
    <AnimatePresence>
      {bubbleOpen && !prefs.minimized && !isNavEggActive && (
        <motion.section
          className={`b2-bubble align-${bubbleAlign} vert-${isMobile ? sheetVertical : bubbleVertical} ${isMobile ? "is-sheet" : ""}`}
          style={bubbleStyle}
          aria-label="Trợ lý tập trung Buddy"
          initial={
            reduced
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  scale: 0.92,
                  y: bubbleVertical === "above" ? 8 : -8,
                }
          }
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={
            reduced
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  scale: 0.94,
                  y: bubbleVertical === "above" ? 6 : -6,
                }
          }
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          <header className="b2-bubble-head">
            <strong className="b2-bubble-name">
              {buddyName || "Buddy"}
            </strong>
            <div className="b2-bubble-tools">
              <button
                type="button"
                className="b2-tool-btn"
                onClick={() => {
                  unlockAudio();
                  updatePrefs((old) => ({ ...old, muted: !old.muted }));
                }}
                aria-label={
                  prefs.muted
                    ? "Bật âm thanh Buddy"
                    : "Tắt tiếng Buddy"
                }
                title={
                  prefs.muted
                    ? "Bật âm"
                    : "Tắt tiếng"
                }
              >
                {prefs.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              <button
                type="button"
                className={`b2-tool-btn ${settingsOpen ? "active" : ""}`}
                onClick={() => setSettingsOpen((v) => !v)}
                aria-expanded={settingsOpen}
                aria-label="Cài đặt âm thanh và quyền riêng tư"
                title="Cài đặt Buddy"
              >
                <SlidersHorizontal size={15} />
              </button>
              <button
                type="button"
                className="b2-tool-btn"
                onClick={handleMinimize}
                aria-label="Thu gọn Buddy vào mép"
                title="Thu gọn"
              >
                <Minimize2 size={15} />
              </button>
              <button
                type="button"
                className="b2-tool-btn"
                onClick={handleDismiss}
                aria-label="Ẩn Buddy"
                title="Tạm ẩn"
              >
                <X size={15} />
              </button>
            </div>
          </header>

          {caring && <CareRow />}

          {/* Transparent Audio, Speed & Privacy Panel */}
          {settingsOpen && (
            <div className="b2-settings-panel">
              <VoiceSettings
               
                character={kind}
                voiceState={voicePrefs.enabled ? voiceState : "off"}
                notice={voiceNotice}
                muted={prefs.muted}
                canReplay={canReplayVoice}
                onPreview={previewVoice}
                onStop={stopVoiceNow}
                onReplay={replayVoice}
              />
              <div className="b2-setting-row">
                <label htmlFor="b2-volume">
                  Âm lượng giọng blip
                </label>
                <input
                  id="b2-volume"
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(prefs.volume * 100)}
                  onChange={(e) => {
                    const v = Number(e.target.value) / 100;
                    updatePrefs((old) => ({
                      ...old,
                      volume: v,
                      muted: v === 0,
                    }));
                  }}
                />
              </div>
              <div className="b2-setting-row">
                <span>Tốc độ chữ</span>
                <div
                  className="b2-speed-group"
                  role="group"
                  aria-label="Text speed"
                >
                  {(
                    [
                      ["slow", "Chậm"],
                      ["normal", "Vừa"],
                      ["fast", "Nhanh"],
                      ["instant", "Hiện ngay"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={prefs.speed === id ? "active" : ""}
                      onClick={() =>
                        updatePrefs((old) => ({ ...old, speed: id }))
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="b2-privacy-toggle">
                <input
                  type="checkbox"
                  checked={prefs.contextAware}
                  onChange={(e) =>
                    updatePrefs((old) => ({
                      ...old,
                      contextAware: e.target.checked,
                    }))
                  }
                />
                <span>
                  <Shield size={13} aria-hidden="true" />
                  Gợi ý theo ngữ cảnh trong Focus Buddy (chỉ cục bộ, không theo dõi trang khác)
                </span>
              </label>
              <div className="b2-privacy-actions">
                <button
                  type="button"
                  className="b2-link-btn"
                  onClick={() => {
                    recentTurnsRef.current = [];
                    updatePrefs((old) => ({ ...old, history: [] }));
                    setDialogue({
                      fullText: "Đã xóa lịch sử hoạt động cục bộ của Buddy.",
                      shownText: "Đã xóa lịch sử hoạt động cục bộ của Buddy.",
                      expression: "relieved",
                      done: true,
                    });
                  }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  {`Xóa lịch sử (${prefs.history.length})`}
                </button>
                <button
                  type="button"
                  className="b2-link-btn"
                  onClick={handleDismiss}
                >
                  <EyeOff size={13} aria-hidden="true" />
                  Tắt Buddy
                </button>
              </div>
            </div>
          )}

          {/* Clickable Dialogue Text */}
          <div className="b2-dialogue-body">
            {dialogue ? (
              <button
                type="button"
                className="b2-dialogue-text"
                onClick={revealDialogueNow}
                title={
                  !dialogue.done
                    ? "Nhấn để hiện toàn bộ chữ"
                    : undefined
                }
              >
                {/* Screen readers hear the whole line once, not every revealed letter. */}
                <span className="b2-sr-only" aria-live="polite">
                  {dialogue.fullText}
                </span>
                {/* The unrevealed rest keeps its space, so the bubble never reflows mid-line. */}
                <span aria-hidden="true">
                  <span>{dialogue.shownText}</span>
                  {!dialogue.done && <span className="b2-caret" />}
                  {!dialogue.done && (
                    <span className="b2-dialogue-rest">
                      {dialogue.fullText.slice(dialogue.shownText.length)}
                    </span>
                  )}
                </span>
              </button>
            ) : (
              <p className="b2-dialogue-placeholder">
                Hỏi gợi ý tập trung nhanh hoặc bắt đầu 20 phút ngoại tuyến nhé.
              </p>
            )}

            {(dialogue?.source || dialogue?.note) && (
              <p className="b2-dialogue-note">
                {dialogue.source && (
                  <span className="b2-dialogue-source">{dialogue.source}</span>
                )}
                {dialogue.source && dialogue.note && " · "}
                {dialogue.note}
              </p>
            )}

            {dialogue?.action && dialogue.done && (
              <div className="b2-action-row">
                <button
                  type="button"
                  className="b2-context-action"
                  onClick={() => handleActionClick(dialogue.action!)}
                >
                  <span>{dialogue.action.label}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Compact Quick Suggestions */}
          {(!dialogue || dialogue.done) && (
            <div className="b2-quick-chips">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="b2-quick-chip"
                  onClick={() => void submitMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
              <button
                type="button"
                className="b2-quick-chip"
                onClick={() => {
                  setBubbleOpen(false);
                  navigate(TOUR_PATH);
                }}
              >
                Dẫn mình đi một vòng
              </button>
            </div>
          )}

          {/* Compact Message Input */}
          <form className="b2-input-form" onSubmit={handleFormSubmit}>
            <input
              type="text"
              className="b2-input"
              value={inputValue}
              maxLength={240}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Hỏi Buddy cách tập trung…"
              aria-label="Nhắn tin cho Buddy"
            />
            <button
              type="submit"
              className="b2-send-btn"
              disabled={!inputValue.trim()}
              aria-label="Gửi cho Buddy"
            >
              <Send size={16} aria-hidden="true" />
            </button>
          </form>
        </motion.section>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* GPU-composited Floating Buddy Root */}
      <motion.div
        ref={containerRef}
        data-testid="buddy2-root"
        className={`b2-root ${dragging ? "is-dragging" : ""} ${prefs.minimized || isTucked ? `is-peeking edge-${peekEdge}` : ""} ${isTucked ? "is-tucked" : ""} ${isMobile ? "is-mobile" : ""} ${isNavEggActive ? "is-nav-stunt" : ""}`}
        data-buddy-state={machine.state}
        data-buddy-expression={machine.expression}
        data-voice-state={voicePrefs.enabled ? voiceState : "off"}
        initial={
          reduced
            ? { x: targetHomeX, y: targetHomeY, opacity: 1 }
            : { x: targetHomeX + 38, y: targetHomeY - 40, opacity: 0 }
        }
        animate={rootMotion.animate}
        transition={rootMotion.transition}
      >
        {/* Speech bubble: desktop bubbles ride along with Buddy inside the root. */}
        {!isMobile && bubbleLayer}

        {/* Draggable Character Trigger */}
        <button
          type="button"
          className="b2-character-btn"
          aria-expanded={bubbleOpen}
          aria-label={
            prefs.minimized || isTucked
              ? "Mở Buddy từ mép màn hình"
              : "Trò chuyện với Buddy hoặc kéo để di chuyển"
          }
          onClick={handleCharacterClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
            setDragging(false);
          }}
        >
          <AnimatedBuddySvg
            kind={kind}
            color={color}
            accessory={accessory}
            state={machine.state}
            expression={machine.expression}
            mouthOpen={mouthOpen}
            mouthVariant={mouthVariant}
            pointDirection={machine.pointDirection}
            size={displaySize}
            reducedMotion={reduced}
          />
          {!bubbleOpen && !prefs.minimized && !isTucked && !dragging && !isNavEggActive && !hintGone && (
            // A standing hint while the bubble is closed; the button's own label covers screen readers.
            <span className="b2-help-hint" aria-hidden="true">
              Bấm vào tôi nếu bạn cần sự giúp đỡ
            </span>
          )}
          {unreadPulse && !bubbleOpen && !isNavEggActive && (
            <span className="b2-unread-indicator" aria-hidden="true">
              !
            </span>
          )}
        </button>
        {caring && !isNavEggActive && <CareBar edge={prefs.minimized || isTucked ? peekEdge : undefined} />}
      </motion.div>

      {isMobile && sheetHost && createPortal(bubbleLayer, sheetHost)}

    </>
  );
}
