import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { apiBaseUrl, apiConfigured, cloudConfigured, supabase } from "../cloud";
import { SAMPLE_PEOPLE } from "../sample/room";
import { sampleRole } from "../sample/role";
import {
  DEFAULT_MODERATION_MODEL,
  normalizeMessageText,
  runRuleModeration,
  validateDisplayName,
  type ModerationResult,
} from "./moderation";
import {
  DISCORD_CHANNELS,
  MAIN_ROOM,
  createInitialMessages,
  type DiscordChannel,
  type DiscordMessage,
  type ModerationLogEntry,
  type ModerationStatusInfo,
  type StudentPresence,
} from "./discordTypes";
import {
  createRateLimiter,
  readMutedAuthors,
  saveMutedAuthors,
} from "./peerSafety";
import { letBackIn, pin, post, QUIET, react, readFeed, removeAny, sendAway, sentMessageIds, takeBack, type Standing } from "./feed";
import { useSay } from "../foundation/reader";

const PROFILE_STORAGE_KEY = "focus-buddy-discord-profile-v1";
const FALLBACK_STORAGE_KEY = "focus-buddy-discord-messages-v1";
const FALLBACK_BC_NAME = "focus-buddy-discord-live-v1";
const SUPABASE_REALTIME_ROOM = "focus-buddy-discord-hub-v1";
const OWN_STORAGE_KEY = "focus-buddy-discussion-own-v1";
const MAX_OWN_IDS = 300;
const MAX_LOCAL_MESSAGES_PER_CHANNEL = 120;

export interface StudentProfile {
  alias: string;
  className: string;
  buddy: string;
  status: StudentPresence["status"];
}

export interface RejectionAlert {
  reason: string;
  category: string;
  engine: "groq" | "rules";
  model?: string;
}

export type DiscussionTransport =
  | "connecting"
  | "supabase"
  | "ws"
  | "sse"
  | "local";

function generateClientId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* fallback below */
  }
  return `stu-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const AVATAR_KEYS = [
  "fox",
  "owl",
  "cat",
  "rabbit",
  "panda",
  "dragon",
  "axolotl",
  "penguin",
] as const;

function pickRandomAvatar(): string {
  return AVATAR_KEYS[Math.floor(Math.random() * AVATAR_KEYS.length)];
}

function normalizeAliasKey(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

function readInitialProfileState(): {
  profile: StudentProfile;
  configured: boolean;
} {
  try {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<StudentProfile> & {
        configured?: boolean;
      };
      if (parsed && typeof parsed.alias === "string" && parsed.alias.trim()) {
        const cleaned = parsed.alias.trim().slice(0, 28);
        const isGeneric = /^(học sinh|hoc sinh|mầm nhỏ)$/i.test(cleaned);
        return {
          profile: {
            alias: cleaned,
            className:
              typeof parsed.className === "string" && parsed.className
                ? parsed.className
                : "8A",
            buddy:
              typeof parsed.buddy === "string" && parsed.buddy
                ? parsed.buddy
                : pickRandomAvatar(),
            status:
              parsed.status === "solving" || parsed.status === "break"
                ? parsed.status
                : "focusing",
          },
          configured: Boolean(parsed.configured) && !isGeneric,
        };
      }
    }
  } catch {
    /* ignore storage errors */
  }
  return {
    profile: {
      alias: "",
      className: "8A",
      buddy: pickRandomAvatar(),
      status: "focusing",
    },
    configured: false,
  };
}

function saveLocalProfile(profile: StudentProfile, configured = true): void {
  try {
    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ ...profile, configured }),
    );
  } catch {
    /* ignore */
  }
}

function readFallbackMessages(): Record<string, DiscordMessage[]> {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, DiscordMessage[]>;
      if (parsed && typeof parsed === "object") {
        const seed = createInitialMessages();
        const merged: Record<string, DiscordMessage[]> = {};
        for (const ch of DISCORD_CHANNELS) {
          const list = Array.isArray(parsed[ch.id]) ? parsed[ch.id] : seed[ch.id];
          merged[ch.id] = list.filter((m) => {
            if (m.authorId === "system-automod") return false;
            if (m.id.startsWith("seed-") && m.id !== "seed-rules-1") return false;
            if (m.authorId.startsWith("seed-")) return false;
            if (m.authorId.startsWith("system-")) return true;
            return runRuleModeration(m.body).decision === "allow";
          });
        }
        return merged;
      }
    }
  } catch {
    /* ignore */
  }
  return createInitialMessages();
}

function saveFallbackMessages(map: Record<string, DiscordMessage[]>): void {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

/**
 * Messages written on this device. The client id is new on every visit, so
 * this list is what keeps a student's own words theirs after a refresh.
 */
function readOwnIds(): Set<string> {
  const saved = sentMessageIds();
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(OWN_STORAGE_KEY) || "[]");
    if (Array.isArray(parsed)) saved.push(...parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    /* ignore */
  }
  return new Set(saved);
}

function saveOwnIds(ids: Set<string>): void {
  try {
    localStorage.setItem(OWN_STORAGE_KEY, JSON.stringify([...ids].slice(-MAX_OWN_IDS)));
  } catch {
    /* ignore */
  }
}

function computeCounts(
  map: Record<string, DiscordMessage[]>,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const ch of DISCORD_CHANNELS) {
    counts[ch.id] = (map[ch.id] || []).length;
  }
  return counts;
}

function mergeMessageList(
  existing: DiscordMessage[],
  incoming: DiscordMessage[],
): DiscordMessage[] {
  const byId = new Map<string, DiscordMessage>();
  for (const m of existing) byId.set(m.id, m);
  for (const m of incoming) {
    if (m && typeof m.id === "string" && typeof m.body === "string") {
      byId.set(m.id, m);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-MAX_LOCAL_MESSAGES_PER_CHANNEL);
}

function buildWebSocketUrl(): string {
  if (typeof window === "undefined") return "";
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return `${protocol}//${window.location.host}${base}/ws/discussion`;
}

function candidateExpressApiBases(): string[] {
  if (typeof window === "undefined" || !/^https?:$/.test(window.location.protocol)) {
    return [];
  }
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  const list = base ? [`${base}/api`, "/api"] : ["/api"];
  return Array.from(new Set(list));
}

async function probeExpressBackend(): Promise<{
  apiBase: string;
  moderation?: ModerationStatusInfo;
} | null> {
  if (typeof fetch !== "function") return null;
  for (const apiBase of candidateExpressApiBases()) {
    try {
      const res = await fetch(`${apiBase}/discussion/health`, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) continue;
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) continue;
      const data = (await res.json()) as {
        ok?: boolean;
        moderation?: ModerationStatusInfo;
      };
      if (data?.ok) {
        return { apiBase, moderation: data.moderation };
      }
    } catch {
      /* try next candidate */
    }
  }
  return null;
}

let supabaseModerateUnavailable = false;

async function moderateViaSupabaseEdge(
  text: string,
  channelId: string,
): Promise<ModerationResult | null> {
  if (!apiConfigured || !supabase || supabaseModerateUnavailable) return null;
  try {
    const saved = await supabase.auth.getSession();
    // Not renewed because of the network: a guest session in its place would sign the account out.
    if (saved.error) return null;
    let { data } = saved;
    if (!data.session) {
      const guest = await supabase.auth.signInAnonymously();
      data = { session: guest.data.session };
    }
    if (!data.session) return null;
    const response = await fetch(`${apiBaseUrl}/moderate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${data.session.access_token}`,
      },
      body: JSON.stringify({ text, channel: channelId }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 404) {
      supabaseModerateUnavailable = true;
      return null;
    }
    if (!response.ok) return null;
    const json = (await response.json()) as ModerationResult;
    if (json.decision === "allow" || json.decision === "block") {
      return json;
    }
    return null;
  } catch {
    return null;
  }
}

async function moderateViaExpressApi(
  apiBase: string,
  text: string,
  channelId: string,
  alias: string,
): Promise<ModerationResult | null> {
  try {
    const response = await fetch(`${apiBase}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, channelId, alias }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const json = (await response.json()) as ModerationResult;
    if (json.decision === "allow" || json.decision === "block") {
      return json;
    }
    return null;
  } catch {
    return null;
  }
}

export function useDiscordDiscussion() {
  const say = useSay();
  const [channels] = useState<DiscordChannel[]>(DISCORD_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<string>(MAIN_ROOM);
  // Messages saved on this device, so a refresh does not empty the room even
  // when no other student is online to send the history back.
  const [savedStore] = useState(readFallbackMessages);
  const [messages, setMessages] = useState<DiscordMessage[]>(
    () => savedStore[MAIN_ROOM] || [],
  );
  const [channelCounts, setChannelCounts] = useState<Record<string, number>>(
    () => computeCounts(savedStore),
  );
  const [initialProfileState] = useState(readInitialProfileState);
  const [profile, setProfile] = useState<StudentProfile>(
    () => initialProfileState.profile,
  );
  const [profileConfigured, setProfileConfigured] = useState<boolean>(
    () => initialProfileState.configured,
  );
  const [clientId, setClientId] = useState<string>(generateClientId);
  const [members, setMembers] = useState<StudentPresence[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [connectionState, setConnectionState] = useState<
    "connecting" | "live" | "local"
  >("connecting");
  const [transport, setTransport] = useState<DiscussionTransport>("connecting");
  const [moderationStatus, setModerationStatus] =
    useState<ModerationStatusInfo>({
      groqConfigured: false,
      engine: "rules",
      model: DEFAULT_MODERATION_MODEL,
      checkedCount: 0,
      blockedCount: 0,
    });
  const [moderationLog, setModerationLog] = useState<ModerationLogEntry[]>([]);
  const [typingUsers, setTypingUsers] = useState<Record<string, { alias: string; room: string }>>({});
  const [rejection, setRejection] = useState<RejectionAlert | null>(null);
  const [notice, setNotice] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  // Authors this student hid via "report"; kept only on this device.
  const mutedRef = useRef<Set<string>>(readMutedAuthors());
  const [mutedCount, setMutedCount] = useState(() => mutedRef.current.size);
  const [ownIds] = useState(readOwnIds);
  // What the server says about the room: who manages it, who is out, what is gone.
  const [care, setCare] = useState<Standing>(QUIET);
  const careRef = useRef(care);
  const gone = useRef({ outside: new Set<string>(), removed: new Set<string>() });
  const [lastHidden, setLastHidden] = useState<{
    authorId: string;
    messages: DiscordMessage[];
  } | null>(null);
  // The server takes five messages in ten seconds; asking first saves the trip.
  const allowOwnMessage = useRef(createRateLimiter(5, 10_000)).current;

  const wsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const rtChannelRef = useRef<RealtimeChannel | null>(null);
  const expressApiBaseRef = useRef<string | null>(null);
  const transportRef = useRef<DiscussionTransport>("connecting");

  const activeChannelRef = useRef(activeChannelId);
  const profileRef = useRef(profile);
  const profileConfiguredRef = useRef(profileConfigured);
  const membersRef = useRef(members);
  const clientIdRef = useRef(clientId);
  const moderationStatusRef = useRef(moderationStatus);
  const moderationLogRef = useRef(moderationLog);
  const storeRef = useRef<Record<string, DiscordMessage[]>>(savedStore);
  // Every store update also sets messages or counts; save after each one.
  useEffect(() => {
    saveFallbackMessages(storeRef.current);
  }, [messages, channelCounts]);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const lastTypingSentRef = useRef<number>(0);
  const typingTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  useEffect(() => {
    activeChannelRef.current = activeChannelId;
  }, [activeChannelId]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    profileConfiguredRef.current = profileConfigured;
  }, [profileConfigured]);

  useEffect(() => {
    membersRef.current = members;
  }, [members]);

  useEffect(() => {
    clientIdRef.current = clientId;
  }, [clientId]);

  useEffect(() => {
    moderationStatusRef.current = moderationStatus;
  }, [moderationStatus]);

  useEffect(() => {
    moderationLogRef.current = moderationLog;
  }, [moderationLog]);

  const setActiveTransport = useCallback(
    (next: DiscussionTransport, conn: "connecting" | "live" | "local") => {
      transportRef.current = next;
      setTransport(next);
      setConnectionState(conn);
    },
    [],
  );

  const registerTyping = useCallback((cid: string, alias: string, room: string) => {
    setTypingUsers((prev) => ({ ...prev, [cid]: { alias, room } }));
    const oldTimer = typingTimersRef.current.get(cid);
    if (oldTimer) clearTimeout(oldTimer);
    typingTimersRef.current.set(
      cid,
      setTimeout(() => {
        setTypingUsers((prev) => {
          const next = { ...prev };
          delete next[cid];
          return next;
        });
        typingTimersRef.current.delete(cid);
      }, 2800),
    );
  }, []);

  const applyMessageCreated = useCallback(
    (channelId: string, msg: DiscordMessage, persistLocal = false) => {
      if (mutedRef.current.has(msg.authorId) || mutedRef.current.has(msg.writer ?? "")) return;
      if (gone.current.outside.has(msg.authorId) || gone.current.removed.has(msg.id)) return;
      const prevList = storeRef.current[channelId] || [];
      if (prevList.some((item) => item.id === msg.id)) return;
      if (msg.authorId === clientIdRef.current) {
        ownIds.add(msg.id);
        saveOwnIds(ownIds);
      }
      const nextList = [...prevList, msg].slice(-MAX_LOCAL_MESSAGES_PER_CHANNEL);
      storeRef.current = { ...storeRef.current, [channelId]: nextList };
      if (persistLocal) saveFallbackMessages(storeRef.current);
      setChannelCounts(computeCounts(storeRef.current));
      if (channelId === activeChannelRef.current) {
        setMessages(nextList);
      }
    },
    [ownIds],
  );

  const applyMessageUpdated = useCallback(
    (channelId: string, updated: DiscordMessage, persistLocal = false) => {
      const prevList = storeRef.current[channelId] || [];
      const nextList = prevList.map((m) => (m.id === updated.id ? updated : m));
      storeRef.current = { ...storeRef.current, [channelId]: nextList };
      if (persistLocal) saveFallbackMessages(storeRef.current);
      if (channelId === activeChannelRef.current) {
        setMessages(nextList);
      }
    },
    [],
  );

  const applyMessageDeleted = useCallback(
    (channelId: string, messageId: string, persistLocal = false) => {
      const prevList = storeRef.current[channelId] || [];
      const nextList = prevList.filter((m) => m.id !== messageId);
      storeRef.current = { ...storeRef.current, [channelId]: nextList };
      if (persistLocal) saveFallbackMessages(storeRef.current);
      setChannelCounts(computeCounts(storeRef.current));
      if (channelId === activeChannelRef.current) {
        setMessages(nextList);
      }
    },
    [],
  );

  // How far this page has read, and when it may ask again.
  const since = useRef<string | null>(null);
  const looking = useRef({ timer: 0, at: 0, idle: 0, busy: false, again: false });
  const lastLook = useRef<(wait?: number) => void>(() => {});
  /** Asks the server for everything new. False when it could not be reached. */
  const lookNow = useCallback(async (): Promise<boolean> => {
    const turn = looking.current;
    if (turn.busy) {
      turn.again = true;
      return true;
    }
    turn.busy = true;
    turn.at = Date.now();
    const whole = since.current === null;
    const next = await readFeed(clientIdRef.current, since.current);
    turn.busy = false;
    if (turn.again) {
      turn.again = false;
      lastLook.current();
    }
    if (!next) return false;
    turn.idle = next.messages.length || next.removed.length ? 0 : turn.idle + 1;
    since.current = next.at;
    gone.current = { outside: new Set(next.outside), removed: new Set([...gone.current.removed, ...next.removed]) };
    const wasOut = careRef.current.out;
    careRef.current = { manager: next.manager, out: next.out, outside: next.outside, people: next.people };
    // Let in again: what was said in the meantime has to be read from the start.
    if (wasOut && !next.out) {
      since.current = null;
      turn.idle = 0;
      lastLook.current();
    }
    setCare((old) => (JSON.stringify(old) === JSON.stringify(careRef.current) ? old : careRef.current));

    const hidden = (m: DiscordMessage) => gone.current.removed.has(m.id) || mutedRef.current.has(m.authorId) || mutedRef.current.has(m.writer ?? "");
    const before = ownIds.size;
    for (const m of next.messages) if (m.mine) ownIds.add(m.id);
    if (ownIds.size !== before) saveOwnIds(ownIds);
    // The first answer is the whole truth: what this device still has and the server does not is gone.
    const start = whole ? createInitialMessages() : storeRef.current;
    const store = Object.fromEntries(
      DISCORD_CHANNELS.map(({ id }) => {
        const news = next.messages.filter((m) => m.channelId === id);
        const list = news.length ? mergeMessageList(start[id] || [], news) : start[id] || [];
        return [id, list.some(hidden) ? list.filter((m) => !hidden(m)) : list];
      }),
    );
    storeRef.current = store;
    setChannelCounts(computeCounts(store));
    setMessages(store[activeChannelRef.current] || []);
    setMembers((old) => (old.some((m) => gone.current.outside.has(m.clientId)) ? old.filter((m) => !gone.current.outside.has(m.clientId)) : old));
    const channel = rtChannelRef.current;
    if (channel && next.out) void channel.untrack();
    else if (channel && wasOut && profileConfiguredRef.current) {
      const p = profileRef.current;
      void channel.track({ clientId: clientIdRef.current, alias: p.alias, className: p.className, buddy: p.buddy, status: p.status, channelId: activeChannelRef.current });
    }
    return true;
  }, [ownIds]);
  /**
   * Anybody can say "look again", so it is done at most once in 0.7 seconds, less and less often
   * while nothing new comes of it, and not by a whole class in the same instant.
   */
  const lookSoon = useCallback(
    (wait = Math.random() * 250) => {
      const turn = looking.current;
      if (turn.timer) return;
      const gap = Math.min(6000, 700 * 2 ** Math.max(0, turn.idle - 4));
      turn.timer = window.setTimeout(
        () => {
          turn.timer = 0;
          void lookNow();
        },
        Math.max(wait, turn.at + gap - Date.now(), 0),
      );
    },
    [lookNow],
  );
  lastLook.current = lookSoon;
  const tellRoom = useCallback(() => {
    void rtChannelRef.current?.send({ type: "broadcast", event: "room:changed", payload: {} });
  }, []);
  useEffect(() => {
    if (transport !== "supabase") return;
    // Where the live line is closed, as in some school networks, the page asks by itself.
    const often = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const live = rtChannelRef.current?.state === "joined";
      if (!live || Date.now() - looking.current.at > 60_000) {
        looking.current.idle = 0;
        lookSoon();
      }
    }, 6000);
    const seen = () => {
      if (document.visibilityState !== "visible") return;
      looking.current.idle = 0;
      lookSoon();
    };
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.clearInterval(often);
      window.clearTimeout(looking.current.timer);
      looking.current.timer = 0;
      document.removeEventListener("visibilitychange", seen);
    };
  }, [transport, lookSoon]);
  /** What was done here is seen here at once, and by the others a moment later. */
  const settled = useCallback(
    async (work: Promise<boolean>) => {
      const ok = await work;
      await lookNow();
      if (ok) tellRoom();
      return ok;
    },
    [lookNow, tellRoom],
  );
  /** The server's room cannot be reached: nothing done here now would last. */
  const cutOff = useCallback(() => {
    if (transportRef.current !== "local" || !cloudConfigured || !supabase || sampleRole()) return false;
    setNotice(say("Em đang ngoại tuyến. Có mạng rồi em thử lại nhé."));
    return true;
  }, []);
  const sendOut = useCallback(
    (author: string, alias: string, hours: number | null, wipe: boolean) => settled(sendAway(author, alias, hours, wipe)),
    [settled],
  );
  const letIn = useCallback((author: string) => settled(letBackIn(author)), [settled]);

  const syncFallbackPresence = useCallback(() => {
    const p = profileRef.current;
    const others = sampleRole() ? SAMPLE_PEOPLE : [];
    if (!profileConfiguredRef.current || !p.alias) {
      setMembers(others);
      setOnlineCount(others.length);
      return;
    }
    setMembers([
      ...others,
      {
        clientId: clientIdRef.current,
        alias: p.alias,
        className: p.className,
        buddy: p.buddy,
        status: p.status,
        channelId: activeChannelRef.current,
      },
    ]);
    setOnlineCount(others.length + 1);
  }, []);

  const syncSupabasePresenceFromChannel = useCallback(
    (channel: RealtimeChannel) => {
      const rawState = channel.presenceState<StudentPresence>();
      const byId = new Map<string, StudentPresence>();
      for (const [key, list] of Object.entries(rawState)) {
        if (!Array.isArray(list) || list.length === 0) continue;
        const latest = list[list.length - 1];
        if (!latest || typeof latest.alias !== "string" || latest.isBot) continue;
        const id = latest.clientId || key;
        if (id === "system-automod" || gone.current.outside.has(id)) continue;
        byId.set(id, {
          clientId: id,
          alias: latest.alias,
          className: latest.className || "8A",
          buddy: latest.buddy || "fox",
          status:
            latest.status === "solving" || latest.status === "break"
              ? latest.status
              : "focusing",
          channelId: latest.channelId || MAIN_ROOM,
        });
      }
      // Ensure self is present once configured, even before first presence echo returns
      if (
        profileConfiguredRef.current &&
        profileRef.current.alias &&
        !byId.has(clientIdRef.current)
      ) {
        const p = profileRef.current;
        byId.set(clientIdRef.current, {
          clientId: clientIdRef.current,
          alias: p.alias,
          className: p.className,
          buddy: p.buddy,
          status: p.status,
          channelId: activeChannelRef.current,
        });
      }
      const liveStudents = Array.from(byId.values());
      setMembers(liveStudents);
      setOnlineCount(liveStudents.length);
    },
    [],
  );

  // Main multi-tier real-time connection bootstrap:
  // 1. Supabase Realtime (global multi-user sync across GitHub Pages, AI Studio, Incognito, & devices)
  //    + optional Express API bridge for server-side Groq moderation & state hydration when present.
  // 2. Express WebSocket -> Express SSE + HTTP REST fallback (when Supabase is not configured).
  // 3. Offline local BroadcastChannel fallback (only when both cloud & Express server are unreachable).
  useEffect(() => {
    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let wsAttempts = 0;

    // Made-up talk stays in its own tab.
    if (typeof BroadcastChannel !== "undefined" && !sampleRole()) {
      try {
        const bc = new BroadcastChannel(FALLBACK_BC_NAME);
        bc.onmessage = (ev: MessageEvent) => {
          if (transportRef.current !== "local") return;
          const data = ev.data as {
            type?: string;
            messages?: Record<string, DiscordMessage[]>;
          };
          if (data?.type === "sync" && data.messages) {
            storeRef.current = data.messages;
            setMessages(data.messages[activeChannelRef.current] || []);
            setChannelCounts(computeCounts(data.messages));
          }
        };
        bcRef.current = bc;
      } catch {
        /* ignore */
      }
    }

    function activateLocalMode() {
      if (disposed) return;
      setActiveTransport("local", "local");
      const store = readFallbackMessages();
      storeRef.current = store;
      setMessages(store[activeChannelRef.current] || []);
      setChannelCounts(computeCounts(store));
      syncFallbackPresence();
    }

    function handleServerEvent(payload: Record<string, unknown>) {
      if (disposed) return;
      switch (payload.type) {
        case "init": {
          if (typeof payload.clientId === "string") {
            setClientId(payload.clientId);
            clientIdRef.current = payload.clientId;
          }
          if (Array.isArray(payload.messages)) {
            const activeId =
              typeof payload.activeChannelId === "string"
                ? payload.activeChannelId
                : activeChannelRef.current;
            storeRef.current = {
              ...storeRef.current,
              [activeId]: payload.messages as DiscordMessage[],
            };
            if (activeId === activeChannelRef.current) {
              setMessages(payload.messages as DiscordMessage[]);
            }
          }
          if (payload.channelCounts && typeof payload.channelCounts === "object") {
            setChannelCounts(payload.channelCounts as Record<string, number>);
          }
          if (Array.isArray(payload.members)) {
            setMembers(payload.members as StudentPresence[]);
          }
          if (typeof payload.onlineCount === "number") {
            setOnlineCount(payload.onlineCount);
          }
          if (
            payload.moderationStatus &&
            typeof payload.moderationStatus === "object"
          ) {
            setModerationStatus(
              payload.moderationStatus as ModerationStatusInfo,
            );
          }
          if (Array.isArray(payload.moderationLog)) {
            setModerationLog(payload.moderationLog as ModerationLogEntry[]);
          }
          break;
        }
        case "channel:sync": {
          if (
            typeof payload.channelId === "string" &&
            Array.isArray(payload.messages)
          ) {
            storeRef.current = {
              ...storeRef.current,
              [payload.channelId]: payload.messages as DiscordMessage[],
            };
            if (payload.channelId === activeChannelRef.current) {
              setMessages(payload.messages as DiscordMessage[]);
            }
          }
          if (payload.channelCounts && typeof payload.channelCounts === "object") {
            setChannelCounts(payload.channelCounts as Record<string, number>);
          }
          break;
        }
        case "message:created": {
          const msg = payload.message as DiscordMessage | undefined;
          const chId =
            typeof payload.channelId === "string"
              ? payload.channelId
              : msg?.channelId;
          if (msg && chId) {
            applyMessageCreated(chId, msg, false);
          }
          if (payload.channelCounts && typeof payload.channelCounts === "object") {
            setChannelCounts(payload.channelCounts as Record<string, number>);
          }
          setSending(false);
          setRejection(null);
          break;
        }
        case "message:updated": {
          const updated = payload.message as DiscordMessage | undefined;
          const chId =
            typeof payload.channelId === "string"
              ? payload.channelId
              : updated?.channelId;
          if (updated && chId) {
            applyMessageUpdated(chId, updated, false);
          }
          break;
        }
        case "message:deleted": {
          const deletedId = payload.messageId;
          const chId = payload.channelId;
          if (typeof deletedId === "string" && typeof chId === "string") {
            applyMessageDeleted(chId, deletedId, false);
          }
          if (payload.channelCounts && typeof payload.channelCounts === "object") {
            setChannelCounts(payload.channelCounts as Record<string, number>);
          }
          break;
        }
        case "message:rejected": {
          setSending(false);
          setRejection({
            reason:
              typeof payload.reason === "string"
                ? payload.reason
                : "Tin nhắn chưa phù hợp với quy tắc cộng đồng.",
            category:
              typeof payload.category === "string"
                ? payload.category
                : "unsafe_content",
            engine: payload.engine === "groq" ? "groq" : "rules",
            model: typeof payload.model === "string" ? payload.model : undefined,
          });
          break;
        }
        case "presence:updated": {
          if (Array.isArray(payload.members)) {
            setMembers(payload.members as StudentPresence[]);
          }
          if (typeof payload.onlineCount === "number") {
            setOnlineCount(payload.onlineCount);
          }
          break;
        }
        case "moderation:updated": {
          if (
            payload.moderationStatus &&
            typeof payload.moderationStatus === "object"
          ) {
            setModerationStatus(
              payload.moderationStatus as ModerationStatusInfo,
            );
          }
          if (Array.isArray(payload.moderationLog)) {
            setModerationLog(payload.moderationLog as ModerationLogEntry[]);
          }
          break;
        }
        case "typing": {
          if (
            payload.channelId === activeChannelRef.current &&
            typeof payload.clientId === "string" &&
            typeof payload.alias === "string" &&
            payload.clientId !== clientIdRef.current
          ) {
            registerTyping(payload.clientId, payload.alias, activeChannelRef.current);
          }
          break;
        }
        case "notice": {
          if (typeof payload.message === "string") {
            setNotice(payload.message);
          }
          break;
        }
      }
    }

    function connectExpressSse(apiBase: string) {
      if (disposed || typeof EventSource === "undefined") {
        activateLocalMode();
        return;
      }
      const p = profileRef.current;
      const params = new URLSearchParams({
        clientId: clientIdRef.current,
        channelId: activeChannelRef.current,
        alias: p.alias,
        className: p.className,
        buddy: p.buddy,
        status: p.status,
      });
      const es = new EventSource(`${apiBase}/discussion/events?${params.toString()}`);
      sseRef.current = es;

      es.onopen = () => {
        if (disposed) {
          es.close();
          return;
        }
        setActiveTransport("sse", "live");
      };

      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.data)) as Record<string, unknown>;
          handleServerEvent(parsed);
        } catch {
          /* ignore malformed event */
        }
      };

      es.onerror = () => {
        if (disposed) return;
        if (es.readyState === EventSource.CLOSED) {
          sseRef.current = null;
          activateLocalMode();
        }
      };
    }

    function connectExpressWs(apiBase: string | null) {
      if (disposed) return;
      if (typeof WebSocket === "undefined") {
        if (apiBase) connectExpressSse(apiBase);
        else activateLocalMode();
        return;
      }
      const wsUrl = buildWebSocketUrl();
      if (!wsUrl) {
        if (apiBase) connectExpressSse(apiBase);
        else activateLocalMode();
        return;
      }

      let opened = false;
      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl);
      } catch {
        if (apiBase) connectExpressSse(apiBase);
        else activateLocalMode();
        return;
      }
      wsRef.current = ws;

      const openTimeout = setTimeout(() => {
        if (!opened && !disposed) {
          try {
            ws.close();
          } catch {
            /* ignore */
          }
          wsRef.current = null;
          if (apiBase) connectExpressSse(apiBase);
          else activateLocalMode();
        }
      }, 4500);

      ws.onopen = () => {
        opened = true;
        wsAttempts = 0;
        clearTimeout(openTimeout);
        if (disposed) {
          ws.close();
          return;
        }
        setActiveTransport("ws", "live");
        const p = profileRef.current;
        ws.send(
          JSON.stringify({
            type: "profile:update",
            alias: p.alias,
            className: p.className,
            buddy: p.buddy,
            status: p.status,
          }),
        );
        if (activeChannelRef.current !== "tu-hoc") {
          ws.send(
            JSON.stringify({
              type: "channel:switch",
              channelId: activeChannelRef.current,
            }),
          );
        }
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as Record<
            string,
            unknown
          >;
          handleServerEvent(parsed);
        } catch {
          /* ignore */
        }
      };

      ws.onclose = () => {
        clearTimeout(openTimeout);
        if (disposed) return;
        wsRef.current = null;
        if (!opened) {
          if (apiBase) connectExpressSse(apiBase);
          else activateLocalMode();
          return;
        }
        wsAttempts += 1;
        if (wsAttempts <= 3) {
          reconnectTimer = setTimeout(
            () => connectExpressWs(apiBase),
            Math.min(5000, 1200 * wsAttempts),
          );
        } else if (apiBase) {
          connectExpressSse(apiBase);
        } else {
          activateLocalMode();
        }
      };

      ws.onerror = () => {
        clearTimeout(openTimeout);
      };
    }

    /** Who is there, who is writing, and the word that something is new. The messages do not wait for it. */
    function connectSupabaseRealtime() {
      if (disposed || !supabase) return;

      const myId = clientIdRef.current;
      const channel = supabase.channel(SUPABASE_REALTIME_ROOM, {
        config: {
          broadcast: { self: false, ack: false },
          presence: { key: myId },
        },
      });
      rtChannelRef.current = channel;

      channel.on("presence", { event: "sync" }, () => {
        if (disposed) return;
        syncSupabasePresenceFromChannel(channel);
      });

      // Other browsers are not believed: whatever they say has changed is read from the server. A page
      // from before this was so still sends the message itself, a moment before it is saved.
      for (const event of ["room:changed", "message:updated", "message:deleted"])
        channel.on("broadcast", { event }, () => {
          if (!disposed) lookSoon();
        });
      channel.on("broadcast", { event: "message:created" }, () => {
        if (!disposed) lookSoon(1500);
      });

      channel.on("broadcast", { event: "typing" }, ({ payload }) => {
        if (disposed || !payload) return;
        const data = payload as {
          channelId?: string;
          clientId?: string;
          alias?: string;
        };
        if (
          typeof data.channelId === "string" &&
          typeof data.clientId === "string" &&
          data.clientId.length <= 80 &&
          typeof data.alias === "string" &&
          data.clientId !== clientIdRef.current &&
          !mutedRef.current.has(data.clientId) &&
          !gone.current.outside.has(data.clientId)
        ) {
          const alias = validateDisplayName(data.alias);
          if (alias.ok) registerTyping(data.clientId, alias.cleaned, data.channelId);
        }
      });

      channel.subscribe(async (status) => {
        // A line that breaks is taken up again by the library itself.
        if (disposed || status !== "SUBSCRIBED") return;
        if (profileConfiguredRef.current && profileRef.current.alias && !careRef.current.out) {
          const p = profileRef.current;
          try {
            await channel.track({
              clientId: myId,
              alias: p.alias,
              className: p.className,
              buddy: p.buddy,
              status: p.status,
              channelId: activeChannelRef.current,
            });
          } catch {
            /* ignore track error */
          }
        }
        syncSupabasePresenceFromChannel(channel);
        if (transportRef.current === "supabase") lookSoon();
      });
    }

    async function bootstrap() {
      if (sampleRole()) return activateLocalMode();
      const expressHealth = await probeExpressBackend();
      if (disposed) return;

      if (expressHealth) {
        expressApiBaseRef.current = expressHealth.apiBase;
        if (expressHealth.moderation) {
          setModerationStatus(expressHealth.moderation);
        }
      }

      // With Supabase configured (GitHub Pages and AI Studio) its database holds the room, for
      // every tab and every device.
      if (cloudConfigured && supabase) {
        connectSupabaseRealtime();
        // The room opens with the server's first answer. Without one it shows what this device has kept, and asks again.
        const open = async () => {
          if (await lookNow()) {
            if (!disposed) setActiveTransport("supabase", "live");
            return;
          }
          if (disposed) return;
          if (expressHealth) return connectExpressWs(expressHealth.apiBase);
          if (transportRef.current === "connecting") activateLocalMode();
          reconnectTimer = setTimeout(() => void open(), 10_000);
        };
        await open();
        return;
      }

      // Otherwise (self-hosted Express server without Supabase), use WS with SSE fallback
      if (expressHealth) {
        connectExpressWs(expressHealth.apiBase);
        return;
      }

      // No Supabase and no discussion server answered its health check: the WebSocket endpoint
      // is served by that same server, so connecting to it could only fail (and log an error on
      // static hosts such as GitHub Pages). Go straight to offline local mode.
      activateLocalMode();
    }

    void bootstrap();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      for (const t of typingTimersRef.current.values()) clearTimeout(t);
      typingTimersRef.current.clear();

      if (rtChannelRef.current && supabase) {
        try {
          void supabase.removeChannel(rtChannelRef.current);
        } catch {
          /* ignore */
        }
        rtChannelRef.current = null;
      }
      try {
        wsRef.current?.close();
      } catch {
        /* ignore */
      }
      wsRef.current = null;
      try {
        sseRef.current?.close();
      } catch {
        /* ignore */
      }
      sseRef.current = null;
      try {
        bcRef.current?.close();
      } catch {
        /* ignore */
      }
      bcRef.current = null;
    };
  }, [
    applyMessageCreated,
    applyMessageDeleted,
    applyMessageUpdated,
    lookNow,
    lookSoon,
    registerTyping,
    setActiveTransport,
    syncFallbackPresence,
    syncSupabasePresenceFromChannel,
  ]);

  const switchChannel = useCallback((channelId: string) => {
    setActiveChannelId(channelId);
    activeChannelRef.current = channelId;
    setRejection(null);
    setNotice("");

    const ws = wsRef.current;
    if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "channel:switch", channelId }));
      return;
    }

    setMessages(storeRef.current[channelId] || []);

    if (transportRef.current === "supabase") {
      const p = profileRef.current;
      // Nobody is shown to the others before they have given themselves a name.
      if (profileConfiguredRef.current && !careRef.current.out) void rtChannelRef.current?.track({
        clientId: clientIdRef.current,
        alias: p.alias,
        className: p.className,
        buddy: p.buddy,
        status: p.status,
        channelId,
      });
    } else if (transportRef.current === "sse" && expressApiBaseRef.current) {
      const apiBase = expressApiBaseRef.current;
      const p = profileRef.current;
      void fetch(`${apiBase}/discussion/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: clientIdRef.current,
          channelId,
          ...p,
        }),
      }).catch(() => {});
      void fetch(
        `${apiBase}/discussion/state?channelId=${encodeURIComponent(channelId)}`,
        { cache: "no-store" },
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { messages?: DiscordMessage[] } | null) => {
          if (data?.messages && activeChannelRef.current === channelId) {
            storeRef.current = { ...storeRef.current, [channelId]: data.messages };
            setMessages(data.messages);
          }
        })
        .catch(() => {});
    }
  }, []);

  const updateProfile = useCallback(
    (next: StudentProfile): { ok: boolean; error?: string } => {
      const check = validateDisplayName(next.alias);
      if (!check.ok) {
        return { ok: false, error: check.reason };
      }

      const targetKey = normalizeAliasKey(check.cleaned);
      const duplicate = membersRef.current.find(
        (m) =>
          !m.isBot &&
          m.clientId !== clientIdRef.current &&
          normalizeAliasKey(m.alias) === targetKey,
      );
      if (duplicate) {
        return {
          ok: false,
          error: say(`Đang có bạn tên “${check.cleaned}” trong phòng. Em thêm tên lớp vào để các bạn không nhầm nhé.`),
        };
      }

      const cleaned: StudentProfile = {
        alias: check.cleaned,
        className: next.className || "8A",
        buddy: next.buddy || pickRandomAvatar(),
        status: next.status || "focusing",
      };
      const wasConfigured = profileConfiguredRef.current;
      setProfile(cleaned);
      profileRef.current = cleaned;
      setProfileConfigured(true);
      profileConfiguredRef.current = true;
      saveLocalProfile(cleaned, true);

      const ws = wsRef.current;
      if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "profile:update", ...cleaned }));
      } else if (transportRef.current === "supabase" && rtChannelRef.current) {
        void rtChannelRef.current.track({
          clientId: clientIdRef.current,
          ...cleaned,
          channelId: activeChannelRef.current,
        });
      } else if (transportRef.current === "sse" && expressApiBaseRef.current) {
        void fetch(`${expressApiBaseRef.current}/discussion/profile`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: clientIdRef.current,
            channelId: activeChannelRef.current,
            ...cleaned,
          }),
        }).catch(() => {});
      } else {
        syncFallbackPresence();
      }
      setNotice(
        wasConfigured
          ? say("Đã lưu tên và hình của em.")
          : say(`Chào ${cleaned.alias}! Em nhắn được rồi.`),
      );
      return { ok: true };
    },
    [syncFallbackPresence],
  );

  const sendTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1500) return;
    lastTypingSentRef.current = now;

    const ws = wsRef.current;
    if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "typing",
          channelId: activeChannelRef.current,
        }),
      );
      return;
    }

    if (transportRef.current === "supabase" && rtChannelRef.current) {
      void rtChannelRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: {
          channelId: activeChannelRef.current,
          clientId: clientIdRef.current,
          alias: profileRef.current.alias,
        },
      });
      return;
    }

    if (transportRef.current === "sse" && expressApiBaseRef.current) {
      void fetch(`${expressApiBaseRef.current}/discussion/typing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId: clientIdRef.current,
          channelId: activeChannelRef.current,
          alias: profileRef.current.alias,
        }),
      }).catch(() => {});
    }
  }, []);

  const sendMessage = useCallback(
    async (rawBody: string, replyTo?: DiscordMessage | null): Promise<boolean> => {
      const body = normalizeMessageText(rawBody);
      if (!body) return false;
      setRejection(null);
      setNotice("");
      if (!allowOwnMessage(clientIdRef.current)) {
        setNotice(say("Em gửi hơi nhanh. Đợi vài giây rồi gửi tiếp nhé."));
        return false;
      }

      if (careRef.current.out) return false;

      const channelId = activeChannelRef.current;

      // A message written while the room still connects waits for it, so it is
      // delivered and saved for everyone instead of staying on this device.
      if (transportRef.current === "connecting") {
        setSending(true);
        for (let i = 0; i < 80 && transportRef.current === "connecting"; i++)
          await new Promise((done) => setTimeout(done, 100));
      }

      // Express WebSocket direct mode
      const ws = wsRef.current;
      if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
        setSending(true);
        ws.send(
          JSON.stringify({
            type: "message:send",
            channelId,
            body,
            replyToId: replyTo?.id ?? null,
          }),
        );
        return true;
      }

      // Express SSE + REST mode
      if (transportRef.current === "sse" && expressApiBaseRef.current) {
        setSending(true);
        try {
          const p = profileRef.current;
          const res = await fetch(`${expressApiBaseRef.current}/discussion/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              channelId,
              body,
              replyToId: replyTo?.id ?? null,
              clientId: clientIdRef.current,
              alias: p.alias,
              className: p.className,
              buddy: p.buddy,
            }),
          });
          const data = (await res.json()) as {
            ok?: boolean;
            message?: DiscordMessage;
            reason?: string;
            category?: string;
            engine?: "groq" | "rules";
            model?: string;
          };
          if (!res.ok || !data.ok) {
            setRejection({
              reason:
                data.reason || "Tin nhắn chưa phù hợp với quy tắc cộng đồng.",
              category: data.category || "unsafe_content",
              engine: data.engine === "groq" ? "groq" : "rules",
              model: data.model,
            });
            return false;
          }
          if (data.message) {
            applyMessageCreated(channelId, data.message, false);
          }
          return true;
        } finally {
          setSending(false);
        }
      }

      // What cannot be sent goes back into the field, instead of standing here as if it were.
      if (cutOff()) return false;

      // The server's room, or a room on this device alone (made-up talk, a site without a server)
      setSending(true);
      try {
        const localResult = runRuleModeration(body);
        let modResult: ModerationResult = localResult;
        if (localResult.decision === "allow") {
          if (expressApiBaseRef.current) {
            const expressMod = await moderateViaExpressApi(
              expressApiBaseRef.current,
              body,
              channelId,
              profileRef.current.alias,
            );
            if (expressMod) modResult = expressMod;
          } else {
            const edgeResult = await moderateViaSupabaseEdge(body, channelId);
            if (edgeResult) modResult = edgeResult;
          }
        }

        const logItem: ModerationLogEntry = {
          id: generateClientId(),
          channelId,
          alias: profileRef.current.alias,
          decision: modResult.decision,
          category: modResult.category,
          reason: modResult.reason,
          engine: modResult.engine,
          createdAt: new Date().toISOString(),
        };
        setModerationLog((prev) => [logItem, ...prev].slice(0, 15));
        setModerationStatus((prev) => ({
          ...prev,
          groqConfigured:
            modResult.engine === "groq" ? true : prev.groqConfigured,
          engine: modResult.engine === "groq" ? "groq" : prev.engine,
          model: modResult.model || prev.model,
          checkedCount: prev.checkedCount + 1,
          blockedCount:
            prev.blockedCount + (modResult.decision === "block" ? 1 : 0),
        }));

        if (modResult.decision === "block") {
          setRejection({
            reason: modResult.reason,
            category: modResult.category,
            engine: modResult.engine,
            model: modResult.model,
          });
          return false;
        }

        const msg: DiscordMessage = {
          id: generateClientId(),
          channelId,
          authorId: clientIdRef.current,
          alias: profileRef.current.alias,
          className: profileRef.current.className,
          buddy: profileRef.current.buddy,
          body,
          createdAt: new Date().toISOString(),
          pinned: false,
          replyTo: replyTo
            ? {
                id: replyTo.id,
                alias: replyTo.alias,
                excerpt: replyTo.body.slice(0, 96),
              }
            : null,
          reactions: {},
          moderation: {
            engine: modResult.engine,
            category: modResult.category,
            label:
              modResult.engine === "groq"
                ? "Groq AI đã duyệt"
                : "Đã kiểm duyệt",
          },
        };

        if (transportRef.current === "supabase") {
          const sent = await post(msg);
          if (sent !== "sent") {
            if (sent === "out") void lookNow();
            else setNotice(say(sent === "fast" ? "Em gửi hơi nhanh. Đợi vài giây rồi gửi tiếp nhé." : "Chưa gửi được. Em kiểm tra mạng rồi thử lại nhé."));
            return false;
          }
          applyMessageCreated(channelId, { ...msg, mine: true, roleLabel: careRef.current.manager ? "Quản lý" : undefined });
          tellRoom();
          // The server's own copy, with its time, takes the place of this one.
          looking.current.idle = 0;
          lookSoon(600);
          return true;
        }
        const isLocal = transportRef.current === "local";
        applyMessageCreated(channelId, msg, isLocal);
        if (isLocal) bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });

        return true;
      } finally {
        setSending(false);
      }
    },
    [applyMessageCreated, allowOwnMessage, lookNow, lookSoon, tellRoom],
  );

  const toggleReaction = useCallback(
    (messageId: string, emoji: string) => {
      const channelId = activeChannelRef.current;
      const ws = wsRef.current;
      if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "message:react",
            channelId,
            messageId,
            emoji,
          }),
        );
        return;
      }

      if (transportRef.current === "sse" && expressApiBaseRef.current) {
        void fetch(`${expressApiBaseRef.current}/discussion/react`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channelId,
            messageId,
            emoji,
            clientId: clientIdRef.current,
          }),
        }).catch(() => {});
        return;
      }

      if (cutOff()) return;
      const list = storeRef.current[channelId] || [];
      const target = list.find((m) => m.id === messageId);
      if (!target) return;

      const reactions = { ...target.reactions };
      const current = reactions[emoji] || [];
      if (current.includes(clientIdRef.current)) {
        const next = current.filter((id) => id !== clientIdRef.current);
        if (next.length === 0) delete reactions[emoji];
        else reactions[emoji] = next;
      } else {
        reactions[emoji] = [...current, clientIdRef.current];
      }
      const updated: DiscordMessage = { ...target, reactions };
      const isLocal = transportRef.current === "local";
      applyMessageUpdated(channelId, updated, isLocal);

      if (transportRef.current === "supabase") {
        void settled(react(messageId, clientIdRef.current, emoji)).then((ok) => {
          if (!ok) applyMessageUpdated(channelId, target);
        });
      } else if (isLocal) {
        bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });
      }
    },
    [applyMessageUpdated, settled],
  );

  const togglePin = useCallback(
    (messageId: string) => {
      const channelId = activeChannelRef.current;
      const ws = wsRef.current;
      if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "message:pin",
            channelId,
            messageId,
          }),
        );
        return;
      }

      if (transportRef.current === "sse" && expressApiBaseRef.current) {
        void fetch(`${expressApiBaseRef.current}/discussion/pin`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ channelId, messageId }),
        }).catch(() => {});
        return;
      }

      if (cutOff()) return;
      const list = storeRef.current[channelId] || [];
      const target = list.find((m) => m.id === messageId);
      if (!target) return;

      const updated: DiscordMessage = { ...target, pinned: !target.pinned };
      const isLocal = transportRef.current === "local";
      applyMessageUpdated(channelId, updated, isLocal);

      if (transportRef.current === "supabase") {
        void settled(pin(messageId, clientIdRef.current, updated.pinned)).then((ok) => {
          if (!ok) applyMessageUpdated(channelId, target);
        });
      } else if (isLocal) {
        bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });
      }
    },
    [applyMessageUpdated, settled],
  );

  const deleteMessage = useCallback(
    (messageId: string) => {
      const channelId = activeChannelRef.current;
      const ws = wsRef.current;
      if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "message:delete",
            channelId,
            messageId,
          }),
        );
        return;
      }

      if (transportRef.current === "sse" && expressApiBaseRef.current) {
        void fetch(`${expressApiBaseRef.current}/discussion/delete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channelId,
            messageId,
            clientId: clientIdRef.current,
          }),
        }).catch(() => {});
        return;
      }

      if (cutOff()) return;
      const list = storeRef.current[channelId] || [];
      const own = list.some((m) => m.id === messageId && (m.authorId === clientIdRef.current || ownIds.has(m.id)));
      if (!own && careRef.current.manager) {
        void settled(removeAny(messageId)).then((ok) => {
          if (!ok) setNotice("Chưa xóa được tin này. Bạn thử lại nhé.");
        });
        return;
      }
      const target = list.find(
        (m) =>
          m.id === messageId &&
          (m.authorId === clientIdRef.current || ownIds.has(m.id)),
      );
      if (!target) return;

      const isLocal = transportRef.current === "local";
      applyMessageDeleted(channelId, messageId, isLocal);

      if (transportRef.current === "supabase") {
        void settled(takeBack(messageId)).then((ok) => {
          if (ok) return;
          applyMessageCreated(channelId, target);
          setNotice(say("Chưa xóa được tin này. Em thử lại nhé."));
        });
      } else if (isLocal) {
        bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });
      }
    },
    [applyMessageCreated, applyMessageDeleted, settled, ownIds],
  );

  /** Hide a message and everything else from its author on this device. */
  const hideAuthorLocally = useCallback(
    (channelId: string, messageId: string) => {
      const target = (storeRef.current[channelId] || []).find(
        (m) => m.id === messageId,
      );
      if (!target || target.authorId === clientIdRef.current || ownIds.has(target.id))
        return false;
      if (target.authorId.startsWith("system-")) return false;
      const writer = target.writer ?? target.authorId;
      const theirs = (m: DiscordMessage) => (m.writer ?? m.authorId) === writer;
      mutedRef.current.add(writer);
      saveMutedAuthors(mutedRef.current);
      setMutedCount(mutedRef.current.size);
      setLastHidden({
        authorId: writer,
        messages: Object.values(storeRef.current).flatMap((list) => list.filter(theirs)),
      });
      const next: Record<string, DiscordMessage[]> = {};
      for (const [id, list] of Object.entries(storeRef.current))
        next[id] = list.filter((m) => !theirs(m));
      storeRef.current = next;
      if (transportRef.current === "local") saveFallbackMessages(next);
      setChannelCounts(computeCounts(next));
      setMessages(next[activeChannelRef.current] || []);
      return true;
    },
    [ownIds],
  );

  const reportMessage = useCallback((messageId: string) => {
    const channelId = activeChannelRef.current;
    const hidden = hideAuthorLocally(channelId, messageId);
    const localNotice = hidden
      ? say("Đã ẩn mọi tin của bạn này trên máy em. Nếu em thấy không an toàn, hãy báo thầy cô.")
      : say("Đã ghi lại báo cáo của em.");
    const ws = wsRef.current;
    if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "message:report",
          channelId,
          messageId,
        }),
      );
      setNotice(localNotice);
      return;
    }

    if (expressApiBaseRef.current) {
      void fetch(`${expressApiBaseRef.current}/discussion/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId, messageId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { notice?: string; removed?: boolean } | null) => {
          if (data?.removed) applyMessageDeleted(channelId, messageId, false);
          setNotice(data?.notice || localNotice);
        })
        .catch(() => setNotice(localNotice));
      return;
    }

    // Broadcast rooms have no server-side review queue: hiding locally is
    // the real effect, so the notice says exactly that.
    setNotice(localNotice);
  }, [applyMessageDeleted, hideAuthorLocally]);

  const undoHide = useCallback(() => {
    const last = lastHidden;
    if (!last) return;
    mutedRef.current.delete(last.authorId);
    saveMutedAuthors(mutedRef.current);
    setMutedCount(mutedRef.current.size);
    setLastHidden(null);
    // Everything that was hidden goes back to the place it had.
    const next = { ...storeRef.current };
    for (const msg of last.messages) {
      const list = next[msg.channelId] || [];
      if (list.some((m) => m.id === msg.id)) continue;
      next[msg.channelId] = [...list, msg].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    }
    storeRef.current = next;
    setChannelCounts(computeCounts(next));
    setMessages(next[activeChannelRef.current] || []);
    setNotice("Đã hiện lại tin của bạn này.");
  }, [lastHidden]);

  const unmuteAll = useCallback(() => {
    mutedRef.current.clear();
    saveMutedAuthors(mutedRef.current);
    setMutedCount(0);
    setLastHidden(null);
    setNotice("Đã bỏ ẩn.");
    // Their messages are still on the server: read everything once more.
    since.current = null;
    lookSoon();
  }, [lookSoon]);

  const clearRejection = useCallback(() => setRejection(null), []);
  const clearNotice = useCallback(() => setNotice(""), []);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0];

  /** The last thing said in every room, for the list of rooms. */
  const latest = useMemo(() => {
    const byRoom: Record<string, DiscordMessage | undefined> = {};
    for (const ch of DISCORD_CHANNELS)
      byRoom[ch.id] = (storeRef.current[ch.id] || [])
        .filter((m) => !m.authorId.startsWith("system-"))
        .at(-1);
    return byRoom;
    // Every store update also sets the messages or the counts.
  }, [messages, channelCounts]);

  const isOwn = useCallback(
    (msg: DiscordMessage) => msg.authorId === clientId || ownIds.has(msg.id),
    [clientId, ownIds],
  );
  /** A discussion server only lets the visit that wrote a message delete it. */
  const canDelete = useCallback(
    (msg: DiscordMessage) =>
      msg.authorId === clientId ||
      care.manager ||
      (ownIds.has(msg.id) && transport !== "ws" && transport !== "sse"),
    [care.manager, clientId, ownIds, transport],
  );

  return {
    care,
    sendOut,
    letIn,
    channels,
    activeChannel,
    activeChannelId,
    messages,
    channelCounts,
    latest,
    isOwn,
    canDelete,
    profile,
    profileConfigured,
    clientId,
    members,
    onlineCount,
    connectionState,
    transport,
    moderationStatus,
    moderationLog,
    typingNames: Object.values(typingUsers).filter((one) => one.room === activeChannelId).map((one) => one.alias),
    /** How many messages of others a room has heard since `at`. */
    newsIn: (room: string, at: string) => (storeRef.current[room] || []).filter((m) => m.createdAt > at && !isOwn(m) && !m.id.startsWith("seed-")).length,
    /** Who is writing in a room right now. */
    typingIn: (room: string) => Object.values(typingUsers).filter((one) => one.room === room).map((one) => one.alias),
    rejection,
    notice,
    sending,
    switchChannel,
    updateProfile,
    sendTyping,
    sendMessage,
    toggleReaction,
    togglePin,
    deleteMessage,
    reportMessage,
    undoHide,
    canUndoHide: lastHidden !== null,
    mutedCount,
    unmuteAll,
    clearRejection,
    clearNotice,
  };
}
