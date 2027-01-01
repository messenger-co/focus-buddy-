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
  createInitialMessages,
  type DiscordChannel,
  type DiscordMessage,
  type ModerationLogEntry,
  type ModerationStatusInfo,
  type StudentPresence,
} from "./discordTypes";
import {
  createRateLimiter,
  mergePeerUpdate,
  readMutedAuthors,
  sanitizeLogEntry,
  sanitizePeerMessage,
  saveMutedAuthors,
} from "./peerSafety";
import { deleteCloudMessage, loadCloudHistory, saveCloudMessage, savedMessageIds } from "./cloudHistory";
import { callAll as callEverybody, letIn as letBackIn, QUIET, readRoom, removeAnyMessage, sendOut as sendAway, type RoomState } from "./manage";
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
  const saved = savedMessageIds();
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
  const [activeChannelId, setActiveChannelId] = useState<string>("tu-hoc");
  // Messages saved on this device, so a refresh does not empty the room even
  // when no other student is online to send the history back.
  const [savedStore] = useState(readFallbackMessages);
  const [messages, setMessages] = useState<DiscordMessage[]>(
    () => savedStore["tu-hoc"] || [],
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
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const [rejection, setRejection] = useState<RejectionAlert | null>(null);
  const [notice, setNotice] = useState<string>("");
  const [sending, setSending] = useState<boolean>(false);
  // Authors this student hid via "report"; kept only on this device.
  const mutedRef = useRef<Set<string>>(readMutedAuthors());
  const [mutedCount, setMutedCount] = useState(() => mutedRef.current.size);
  const [ownIds] = useState(readOwnIds);
  // What the server says about the room: who manages it, who is out, what is gone.
  const [care, setCare] = useState<RoomState>(QUIET);
  const careRef = useRef(care);
  const gone = useRef({ outside: new Set<string>(), removed: new Set<string>() });
  const [lastHidden, setLastHidden] = useState<{
    authorId: string;
    messages: DiscordMessage[];
  } | null>(null);
  // At most 6 broadcast messages per sender every 10 seconds; our own limit
  // is one lower so nothing we send is ever dropped by other devices.
  const allowPeerMessage = useRef(createRateLimiter(6, 10_000)).current;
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

  const registerTyping = useCallback((cid: string, alias: string) => {
    setTypingUsers((prev) => ({ ...prev, [cid]: alias }));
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
      if (mutedRef.current.has(msg.authorId)) return;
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

  /** Asks the server how the room stands, and takes away what has been removed. */
  const looking = useRef({ timer: 0, at: 0 });
  const lookNow = useCallback(async () => {
    looking.current.at = Date.now();
    const next = await readRoom(clientIdRef.current);
    if (!next) return;
    gone.current = { outside: new Set(next.outside), removed: new Set(next.removed) };
    const wasOut = careRef.current.out;
    careRef.current = next;
    setCare(next);
    const store = Object.fromEntries(
      Object.entries(storeRef.current).map(([id, list]) => [id, list.filter((m) => !gone.current.removed.has(m.id))]),
    );
    storeRef.current = store;
    setChannelCounts(computeCounts(store));
    setMessages(store[activeChannelRef.current] || []);
    const channel = rtChannelRef.current;
    if (!channel || transportRef.current !== "supabase") return;
    if (next.out) void channel.untrack();
    else if (wasOut && profileConfiguredRef.current) {
      const p = profileRef.current;
      void channel.track({ clientId: clientIdRef.current, alias: p.alias, className: p.className, buddy: p.buddy, status: p.status, channelId: activeChannelRef.current });
    }
    setMembers((old) => old.filter((m) => !gone.current.outside.has(m.clientId)));
  }, []);
  /** Anybody can say "look again", so it is done at most once in three seconds, and not by a whole class at once. */
  const lookSoon = useCallback(() => {
    if (looking.current.timer) return;
    const wait = Math.max(0, looking.current.at + 3000 - Date.now()) + Math.random() * 700;
    looking.current.timer = window.setTimeout(() => {
      looking.current.timer = 0;
      void lookNow();
    }, wait);
  }, [lookNow]);
  useEffect(() => {
    if (transport !== "supabase") return;
    void lookNow();
    const seen = () => document.visibilityState === "visible" && lookSoon();
    const often = window.setInterval(seen, 120_000);
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.clearInterval(often);
      window.clearTimeout(looking.current.timer);
      looking.current.timer = 0;
      document.removeEventListener("visibilitychange", seen);
    };
  }, [transport, lookNow, lookSoon]);
  /** What a manager did, seen here at once and by the others a moment later. */
  const managed = useCallback(
    async (work: Promise<boolean>) => {
      const ok = await work;
      if (ok) {
        await lookNow();
        void rtChannelRef.current?.send({ type: "broadcast", event: "room:changed", payload: {} });
      }
      return ok;
    },
    [lookNow],
  );
  const sendOut = useCallback(
    (author: string, alias: string, hours: number | null, wipe: boolean) => managed(sendAway(author, alias, hours, wipe)),
    [managed],
  );
  const letIn = useCallback((author: string) => managed(letBackIn(author)), [managed]);
  const callAll = useCallback(
    (body: string) => managed(callEverybody(activeChannelRef.current, profileRef.current.alias || "Quản lý phòng", body)),
    [managed],
  );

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
          channelId: latest.channelId || "tu-hoc",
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
    let supabaseFallbackTimer: ReturnType<typeof setTimeout> | null = null;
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
            registerTyping(payload.clientId, payload.alias);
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

    function connectSupabaseRealtime(expressApiBase: string | null) {
      if (disposed || !supabase) return;

      const myId = clientIdRef.current;
      const channel = supabase.channel(SUPABASE_REALTIME_ROOM, {
        config: {
          broadcast: { self: false, ack: false },
          presence: { key: myId },
        },
      });
      rtChannelRef.current = channel;

      let subscribed = false;

      // Safety fallback if Supabase Realtime cannot connect within 6s
      supabaseFallbackTimer = setTimeout(() => {
        if (!subscribed && !disposed) {
          try {
            supabase?.removeChannel(channel);
          } catch {
            /* ignore */
          }
          rtChannelRef.current = null;
          if (expressApiBase) {
            connectExpressWs(expressApiBase);
          } else {
            activateLocalMode();
          }
        }
      }, 6000);

      channel.on("presence", { event: "sync" }, () => {
        if (disposed) return;
        syncSupabasePresenceFromChannel(channel);
      });

      // Broadcast payloads come straight from other browsers. Every field is
      // validated again here: no "system" authors, no edits to someone
      // else's words, and the local safety rules run on every message.
      channel.on("broadcast", { event: "message:created" }, ({ payload }) => {
        if (disposed || !payload) return;
        const data = payload as { channelId?: unknown; message?: unknown };
        const msg = sanitizePeerMessage(data.message, data.channelId);
        if (
          msg &&
          msg.authorId !== clientIdRef.current &&
          allowPeerMessage(msg.authorId)
        ) {
          applyMessageCreated(msg.channelId, msg, false);
        }
      });

      channel.on("broadcast", { event: "message:updated" }, ({ payload }) => {
        if (disposed || !payload) return;
        const data = payload as {
          channelId?: unknown;
          message?: { id?: unknown };
        };
        if (typeof data.channelId !== "string" || !data.message) return;
        const existing = (storeRef.current[data.channelId] || []).find(
          (m) => m.id === data.message?.id,
        );
        const merged = existing && mergePeerUpdate(existing, data.message);
        if (merged) applyMessageUpdated(data.channelId, merged, false);
      });

      channel.on("broadcast", { event: "message:deleted" }, ({ payload }) => {
        if (disposed || !payload) return;
        const data = payload as {
          channelId?: unknown;
          messageId?: unknown;
          authorId?: unknown;
        };
        if (
          typeof data.channelId !== "string" ||
          typeof data.messageId !== "string"
        )
          return;
        // Only the author's own device asks to delete a message.
        const target = (storeRef.current[data.channelId] || []).find(
          (m) => m.id === data.messageId,
        );
        if (target && target.authorId === data.authorId) {
          applyMessageDeleted(data.channelId, data.messageId, false);
        }
      });

      channel.on("broadcast", { event: "room:changed" }, () => {
        if (!disposed) lookSoon();
      });

      channel.on("broadcast", { event: "typing" }, ({ payload }) => {
        if (disposed || !payload) return;
        const data = payload as {
          channelId?: string;
          clientId?: string;
          alias?: string;
        };
        if (
          data.channelId === activeChannelRef.current &&
          typeof data.clientId === "string" &&
          data.clientId.length <= 80 &&
          typeof data.alias === "string" &&
          data.clientId !== clientIdRef.current &&
          !mutedRef.current.has(data.clientId) &&
          !gone.current.outside.has(data.clientId)
        ) {
          const alias = validateDisplayName(data.alias);
          if (alias.ok) registerTyping(data.clientId, alias.cleaned);
        }
      });

      channel.on("broadcast", { event: "moderation:log" }, ({ payload }) => {
        if (disposed || !payload) return;
        const entry = sanitizeLogEntry(payload);
        if (!entry) return;
        setModerationLog((prev) =>
          prev.some((e) => e.id === entry.id) ? prev : [entry, ...prev].slice(0, 15),
        );
        setModerationStatus((prev) => ({
          ...prev,
          groqConfigured:
            entry.engine === "groq" ? true : prev.groqConfigured,
          engine: entry.engine === "groq" ? "groq" : prev.engine,
          checkedCount: prev.checkedCount + 1,
          blockedCount: prev.blockedCount + (entry.decision === "block" ? 1 : 0),
        }));
      });

      // Peer history synchronization so Incognito / newly joined tabs see recent live messages
      channel.on("broadcast", { event: "state:request" }, ({ payload }) => {
        if (disposed || !payload) return;
        const data = payload as { requesterId?: string };
        if (!data.requesterId || data.requesterId === clientIdRef.current) return;
        const recentByChannel: Record<string, DiscordMessage[]> = {};
        let hasUserMessages = false;
        for (const ch of DISCORD_CHANNELS) {
          const list = storeRef.current[ch.id] || [];
          const tail = list.slice(-40);
          recentByChannel[ch.id] = tail;
          if (tail.some((m) => !m.id.startsWith("seed-"))) {
            hasUserMessages = true;
          }
        }
        if (!hasUserMessages && moderationLogRef.current.length === 0) return;
        void channel.send({
          type: "broadcast",
          event: "state:snapshot",
          payload: {
            targetId: data.requesterId,
            messagesByChannel: recentByChannel,
            moderationLog: moderationLogRef.current.slice(0, 10),
            checkedCount: moderationStatusRef.current.checkedCount,
            blockedCount: moderationStatusRef.current.blockedCount,
          },
        });
      });

      channel.on("broadcast", { event: "state:snapshot" }, ({ payload }) => {
        if (disposed || !payload) return;
        const data = payload as {
          targetId?: string;
          messagesByChannel?: Record<string, DiscordMessage[]>;
          moderationLog?: ModerationLogEntry[];
          checkedCount?: number;
          blockedCount?: number;
        };
        if (data.targetId && data.targetId !== clientIdRef.current) return;
        if (data.messagesByChannel && typeof data.messagesByChannel === "object") {
          const nextStore = { ...storeRef.current };
          for (const ch of DISCORD_CHANNELS) {
            const incoming = data.messagesByChannel[ch.id];
            if (Array.isArray(incoming) && incoming.length > 0) {
              const safeIncoming = incoming
                .slice(-40)
                .map((m) => sanitizePeerMessage(m, ch.id))
                .filter(
                  (m): m is DiscordMessage =>
                    !!m && !mutedRef.current.has(m.authorId) && !gone.current.removed.has(m.id),
                );
              if (safeIncoming.length > 0) {
                nextStore[ch.id] = mergeMessageList(
                  nextStore[ch.id] || [],
                  safeIncoming,
                );
              }
            }
          }
          storeRef.current = nextStore;
          setChannelCounts(computeCounts(nextStore));
          setMessages(nextStore[activeChannelRef.current] || []);
        }
        const peerLog = Array.isArray(data.moderationLog)
          ? data.moderationLog
              .slice(0, 15)
              .map((item) => sanitizeLogEntry(item))
              .filter((item): item is ModerationLogEntry => !!item)
          : [];
        if (peerLog.length > 0) {
          setModerationLog((prev) => {
            const byId = new Map<string, ModerationLogEntry>();
            for (const item of [...peerLog, ...prev]) {
              byId.set(item.id, item);
            }
            return Array.from(byId.values())
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 15);
          });
        }
        const count = (value: unknown) =>
          typeof value === "number" && Number.isFinite(value) && value >= 0
            ? Math.min(Math.floor(value), 100_000)
            : 0;
        if (typeof data.checkedCount === "number") {
          setModerationStatus((prev) => ({
            ...prev,
            checkedCount: Math.max(prev.checkedCount, count(data.checkedCount)),
            blockedCount: Math.max(prev.blockedCount, count(data.blockedCount)),
          }));
        }
      });

      channel.subscribe(async (status) => {
        if (disposed) return;
        if (status === "SUBSCRIBED") {
          subscribed = true;
          if (supabaseFallbackTimer) {
            clearTimeout(supabaseFallbackTimer);
            supabaseFallbackTimer = null;
          }
          setActiveTransport("supabase", "live");

          if (profileConfiguredRef.current && profileRef.current.alias) {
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

          // Request latest live channel history from any connected peer
          void channel.send({
            type: "broadcast",
            event: "state:request",
            payload: { requesterId: myId },
          });
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT"
        ) {
          if (!subscribed) {
            if (supabaseFallbackTimer) {
              clearTimeout(supabaseFallbackTimer);
              supabaseFallbackTimer = null;
            }
            try {
              supabase?.removeChannel(channel);
            } catch {
              /* ignore */
            }
            rtChannelRef.current = null;
            if (expressApiBase) {
              connectExpressWs(expressApiBase);
            } else {
              activateLocalMode();
            }
          }
        }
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

      // If Supabase is configured (GitHub Pages & AI Studio), use Supabase Realtime as the
      // universal global multi-user bus so Normal tabs, Incognito tabs, and other devices
      // always connect to the exact same live server!
      if (cloudConfigured && supabase) {
        // Hydrate server history first when Express server is also co-located
        if (expressHealth) {
          try {
            const stateRes = await fetch(
              `${expressHealth.apiBase}/discussion/state?channelId=${encodeURIComponent(activeChannelRef.current)}`,
              { cache: "no-store", signal: AbortSignal.timeout(2500) },
            );
            if (stateRes.ok && !disposed) {
              const stateJson = (await stateRes.json()) as {
                messagesByChannel?: Record<string, DiscordMessage[]>;
                moderationStatus?: ModerationStatusInfo;
                moderationLog?: ModerationLogEntry[];
              };
              if (stateJson.messagesByChannel) {
                const nextStore = { ...storeRef.current };
                for (const ch of DISCORD_CHANNELS) {
                  const incoming = stateJson.messagesByChannel[ch.id];
                  if (Array.isArray(incoming)) {
                    nextStore[ch.id] = mergeMessageList(
                      nextStore[ch.id] || [],
                      incoming,
                    );
                  }
                }
                storeRef.current = nextStore;
                setChannelCounts(computeCounts(nextStore));
                setMessages(nextStore[activeChannelRef.current] || []);
              }
              if (stateJson.moderationStatus) {
                setModerationStatus(stateJson.moderationStatus);
              }
              if (Array.isArray(stateJson.moderationLog)) {
                setModerationLog(stateJson.moderationLog);
              }
            }
          } catch {
            /* non-fatal hydration miss */
          }
        }
        // Saved history, so the room is not empty when nobody else is online.
        void loadCloudHistory().then((history) => {
          if (disposed || !history) return;
          const nextStore = { ...storeRef.current };
          for (const [channelId, incoming] of Object.entries(history)) {
            const visible = incoming.filter((m) => !mutedRef.current.has(m.authorId));
            if (visible.length > 0) {
              nextStore[channelId] = mergeMessageList(nextStore[channelId] || [], visible);
            }
          }
          storeRef.current = nextStore;
          setChannelCounts(computeCounts(nextStore));
          setMessages(nextStore[activeChannelRef.current] || []);
        });
        connectSupabaseRealtime(expressHealth?.apiBase ?? null);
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
      if (supabaseFallbackTimer) clearTimeout(supabaseFallbackTimer);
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
    setTypingUsers({});

    const ws = wsRef.current;
    if (transportRef.current === "ws" && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "channel:switch", channelId }));
      return;
    }

    setMessages(storeRef.current[channelId] || []);

    if (transportRef.current === "supabase" && rtChannelRef.current) {
      const p = profileRef.current;
      void rtChannelRef.current.track({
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

      // Supabase Realtime live mode OR offline local fallback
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

        if (transportRef.current === "supabase" && rtChannelRef.current) {
          void rtChannelRef.current.send({
            type: "broadcast",
            event: "moderation:log",
            payload: logItem,
          });
        }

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

        const isLocal = transportRef.current === "local";
        applyMessageCreated(channelId, msg, isLocal);

        if (transportRef.current === "supabase" && rtChannelRef.current) {
          await rtChannelRef.current.send({
            type: "broadcast",
            event: "message:created",
            payload: { channelId, message: msg },
          });
          void saveCloudMessage(msg);
          // Also persist to co-located Express memory if present (for refresh hydration)
          if (expressApiBaseRef.current) {
            void fetch(`${expressApiBaseRef.current}/discussion/messages`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: msg.id,
                channelId,
                body,
                replyToId: replyTo?.id ?? null,
                clientId: clientIdRef.current,
                alias: profileRef.current.alias,
                className: profileRef.current.className,
                buddy: profileRef.current.buddy,
              }),
            }).catch(() => {});
          }
        } else if (isLocal) {
          bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });
        }

        return true;
      } finally {
        setSending(false);
      }
    },
    [applyMessageCreated, allowOwnMessage],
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

      if (transportRef.current === "supabase" && rtChannelRef.current) {
        void rtChannelRef.current.send({
          type: "broadcast",
          event: "message:updated",
          payload: { channelId, message: updated },
        });
      } else if (isLocal) {
        bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });
      }
    },
    [applyMessageUpdated],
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

      const list = storeRef.current[channelId] || [];
      const target = list.find((m) => m.id === messageId);
      if (!target) return;

      const updated: DiscordMessage = { ...target, pinned: !target.pinned };
      const isLocal = transportRef.current === "local";
      applyMessageUpdated(channelId, updated, isLocal);

      if (transportRef.current === "supabase" && rtChannelRef.current) {
        void rtChannelRef.current.send({
          type: "broadcast",
          event: "message:updated",
          payload: { channelId, message: updated },
        });
      } else if (isLocal) {
        bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });
      }
    },
    [applyMessageUpdated],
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

      const list = storeRef.current[channelId] || [];
      const own = list.some((m) => m.id === messageId && (m.authorId === clientIdRef.current || ownIds.has(m.id)));
      if (!own && careRef.current.manager) {
        void managed(removeAnyMessage(messageId)).then((ok) => {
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

      if (transportRef.current === "supabase" && rtChannelRef.current) {
        void rtChannelRef.current.send({
          type: "broadcast",
          event: "message:deleted",
          payload: { channelId, messageId, authorId: target.authorId },
        });
        void deleteCloudMessage(messageId);
      } else if (isLocal) {
        bcRef.current?.postMessage({ type: "sync", messages: storeRef.current });
      }
    },
    [applyMessageDeleted, managed, ownIds],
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
      mutedRef.current.add(target.authorId);
      saveMutedAuthors(mutedRef.current);
      setMutedCount(mutedRef.current.size);
      setLastHidden({
        authorId: target.authorId,
        messages: Object.values(storeRef.current).flatMap((list) =>
          list.filter((m) => m.authorId === target.authorId),
        ),
      });
      const next: Record<string, DiscordMessage[]> = {};
      for (const [id, list] of Object.entries(storeRef.current))
        next[id] = list.filter((m) => m.authorId !== target.authorId);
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
    setNotice("Đã bỏ ẩn. Tin mới của các bạn sẽ hiện lại.");
  }, []);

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
    callAll,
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
    typingNames: Object.values(typingUsers),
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
