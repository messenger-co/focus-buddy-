import { useCallback, useEffect, useRef, useState } from "react";
import { apiBaseUrl, apiConfigured, supabase } from "../cloud";
import {
  DEFAULT_MODERATION_MODEL,
  normalizeMessageText,
  runRuleModeration,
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

const PROFILE_STORAGE_KEY = "focus-buddy-discord-profile-v1";
const FALLBACK_STORAGE_KEY = "focus-buddy-discord-messages-v1";
const FALLBACK_BC_NAME = "focus-buddy-discord-live-v1";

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

function readInitialProfile(): StudentProfile {
  try {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<StudentProfile>;
      if (parsed && typeof parsed.alias === "string" && parsed.alias.trim()) {
        return {
          alias: parsed.alias.trim().slice(0, 28),
          className:
            typeof parsed.className === "string" && parsed.className
              ? parsed.className
              : "8A",
          buddy:
            typeof parsed.buddy === "string" && parsed.buddy
              ? parsed.buddy
              : "fox",
          status:
            parsed.status === "solving" || parsed.status === "break"
              ? parsed.status
              : "focusing",
        };
      }
    }
    const appDemo = localStorage.getItem("focus-buddy-demo");
    if (appDemo) {
      const parsed = JSON.parse(appDemo) as {
        profile?: { display_name?: string; avatar?: string };
      };
      const name = parsed?.profile?.display_name?.trim();
      if (name && name !== "Mầm Nhỏ") {
        return {
          alias: name.slice(0, 28),
          className: "8A",
          buddy: parsed?.profile?.avatar || "fox",
          status: "focusing",
        };
      }
    }
  } catch {
    /* ignore storage errors */
  }
  return {
    alias: "Học sinh",
    className: "8A",
    buddy: "fox",
    status: "focusing",
  };
}

function saveLocalProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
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
          merged[ch.id] = Array.isArray(parsed[ch.id])
            ? parsed[ch.id]
            : seed[ch.id];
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

function buildWebSocketUrl(): string {
  if (typeof window === "undefined") return "";
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const base = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "");
  return `${protocol}//${window.location.host}${base}/ws/discussion`;
}

async function moderateViaSupabaseEdge(
  text: string,
  channelId: string,
): Promise<ModerationResult | null> {
  if (!apiConfigured || !supabase) return null;
  try {
    let { data } = await supabase.auth.getSession();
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
  const [channels] = useState<DiscordChannel[]>(DISCORD_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<string>("tu-hoc");
  const [messages, setMessages] = useState<DiscordMessage[]>(
    () => createInitialMessages()["tu-hoc"],
  );
  const [channelCounts, setChannelCounts] = useState<Record<string, number>>(
    () => {
      const seed = createInitialMessages();
      const counts: Record<string, number> = {};
      for (const ch of DISCORD_CHANNELS) counts[ch.id] = seed[ch.id].length;
      return counts;
    },
  );
  const [profile, setProfile] = useState<StudentProfile>(readInitialProfile);
  const [clientId, setClientId] = useState<string>(
    () => `local-${Math.random().toString(36).slice(2, 10)}`,
  );
  const [members, setMembers] = useState<StudentPresence[]>([]);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [connectionState, setConnectionState] = useState<
    "connecting" | "live" | "local"
  >("connecting");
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

  const wsRef = useRef<WebSocket | null>(null);
  const activeChannelRef = useRef(activeChannelId);
  const profileRef = useRef(profile);
  const clientIdRef = useRef(clientId);
  const fallbackStoreRef = useRef<Record<string, DiscordMessage[]>>(
    readFallbackMessages(),
  );
  const bcRef = useRef<BroadcastChannel | null>(null);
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
    clientIdRef.current = clientId;
  }, [clientId]);

  const computeCounts = (map: Record<string, DiscordMessage[]>) => {
    const counts: Record<string, number> = {};
    for (const ch of DISCORD_CHANNELS) {
      counts[ch.id] = (map[ch.id] || []).length;
    }
    return counts;
  };

  const syncFallbackPresence = useCallback(() => {
    const p = profileRef.current;
    setMembers([
      {
        clientId: "system-automod",
        alias: "Groq AutoMod",
        className: "Bộ lọc an toàn",
        buddy: "owl",
        status: "focusing",
        channelId: "noi-quy",
        isBot: true,
        roleLabel: "AutoMod",
      },
      {
        clientId: clientIdRef.current,
        alias: p.alias,
        className: p.className,
        buddy: p.buddy,
        status: p.status,
        channelId: activeChannelRef.current,
      },
    ]);
    setOnlineCount(1);
  }, []);

  // Setup WebSocket connection with automatic reconnect + static BroadcastChannel fallback
  useEffect(() => {
    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;

    // Cross-tab fallback channel when running on static hosting without WS server
    if (typeof BroadcastChannel !== "undefined") {
      try {
        const bc = new BroadcastChannel(FALLBACK_BC_NAME);
        bc.onmessage = (ev: MessageEvent) => {
          const data = ev.data as {
            type?: string;
            channelId?: string;
            messages?: Record<string, DiscordMessage[]>;
          };
          if (data?.type === "sync" && data.messages) {
            fallbackStoreRef.current = data.messages;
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
      setConnectionState("local");
      const store = readFallbackMessages();
      fallbackStoreRef.current = store;
      setMessages(store[activeChannelRef.current] || []);
      setChannelCounts(computeCounts(store));
      syncFallbackPresence();
    }

    function connect() {
      if (disposed) return;
      if (typeof WebSocket === "undefined") {
        activateLocalMode();
        return;
      }
      const wsUrl = buildWebSocketUrl();
      if (!wsUrl) {
        activateLocalMode();
        return;
      }

      let opened = false;
      let ws: WebSocket;
      try {
        ws = new WebSocket(wsUrl);
      } catch {
        activateLocalMode();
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
          activateLocalMode();
        }
      }, 2500);

      ws.onopen = () => {
        opened = true;
        attempts = 0;
        clearTimeout(openTimeout);
        if (disposed) {
          ws.close();
          return;
        }
        setConnectionState("live");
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
        if (disposed) return;
        let payload: Record<string, unknown>;
        try {
          payload = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        switch (payload.type) {
          case "init": {
            if (typeof payload.clientId === "string") {
              setClientId(payload.clientId);
            }
            if (Array.isArray(payload.messages)) {
              setMessages(payload.messages as DiscordMessage[]);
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
            if (payload.moderationStatus && typeof payload.moderationStatus === "object") {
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
              payload.channelId === activeChannelRef.current &&
              Array.isArray(payload.messages)
            ) {
              setMessages(payload.messages as DiscordMessage[]);
            }
            if (payload.channelCounts && typeof payload.channelCounts === "object") {
              setChannelCounts(payload.channelCounts as Record<string, number>);
            }
            break;
          }

          case "message:created": {
            const msg = payload.message as DiscordMessage | undefined;
            if (payload.channelCounts && typeof payload.channelCounts === "object") {
              setChannelCounts(payload.channelCounts as Record<string, number>);
            }
            if (msg && payload.channelId === activeChannelRef.current) {
              // Idempotent insert by message.id
              setMessages((prev) =>
                prev.some((item) => item.id === msg.id)
                  ? prev
                  : [...prev, msg],
              );
            }
            setSending(false);
            setRejection(null);
            break;
          }

          case "message:updated": {
            const updated = payload.message as DiscordMessage | undefined;
            if (updated && payload.channelId === activeChannelRef.current) {
              setMessages((prev) =>
                prev.map((m) => (m.id === updated.id ? updated : m)),
              );
            }
            break;
          }

          case "message:deleted": {
            const deletedId = payload.messageId;
            if (payload.channelCounts && typeof payload.channelCounts === "object") {
              setChannelCounts(payload.channelCounts as Record<string, number>);
            }
            if (
              typeof deletedId === "string" &&
              payload.channelId === activeChannelRef.current
            ) {
              setMessages((prev) => prev.filter((m) => m.id !== deletedId));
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
              model:
                typeof payload.model === "string" ? payload.model : undefined,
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
            if (payload.moderationStatus && typeof payload.moderationStatus === "object") {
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
              typeof payload.alias === "string"
            ) {
              const cid = payload.clientId;
              const alias = payload.alias;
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
      };

      ws.onclose = () => {
        clearTimeout(openTimeout);
        if (disposed) return;
        wsRef.current = null;
        if (!opened) {
          activateLocalMode();
          return;
        }
        attempts += 1;
        if (attempts <= 4) {
          reconnectTimer = setTimeout(
            connect,
            Math.min(6000, 1000 * attempts),
          );
        } else {
          activateLocalMode();
        }
      };

      ws.onerror = () => {
        clearTimeout(openTimeout);
      };
    }

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      for (const t of typingTimersRef.current.values()) clearTimeout(t);
      typingTimersRef.current.clear();
      try {
        wsRef.current?.close();
      } catch {
        /* ignore */
      }
      wsRef.current = null;
      try {
        bcRef.current?.close();
      } catch {
        /* ignore */
      }
      bcRef.current = null;
    };
  }, [syncFallbackPresence]);

  const switchChannel = useCallback((channelId: string) => {
    setActiveChannelId(channelId);
    setRejection(null);
    setNotice("");
    setTypingUsers({});
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "channel:switch", channelId }));
    } else {
      const store = fallbackStoreRef.current;
      setMessages(store[channelId] || []);
    }
  }, []);

  const updateProfile = useCallback(
    (next: StudentProfile) => {
      const cleaned: StudentProfile = {
        alias: next.alias.trim().slice(0, 28) || "Học sinh",
        className: next.className || "8A",
        buddy: next.buddy || "fox",
        status: next.status || "focusing",
      };
      setProfile(cleaned);
      profileRef.current = cleaned;
      saveLocalProfile(cleaned);
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: "profile:update",
            ...cleaned,
          }),
        );
      } else {
        syncFallbackPresence();
      }
      setNotice("Đã cập nhật hồ sơ thành viên.");
    },
    [syncFallbackPresence],
  );

  const sendTyping = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "typing",
          channelId: activeChannelRef.current,
        }),
      );
    }
  }, []);

  const sendMessage = useCallback(
    async (rawBody: string, replyTo?: DiscordMessage | null): Promise<boolean> => {
      const body = normalizeMessageText(rawBody);
      if (!body) return false;
      setRejection(null);
      setNotice("");

      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        setSending(true);
        ws.send(
          JSON.stringify({
            type: "message:send",
            channelId: activeChannelRef.current,
            body,
            replyToId: replyTo?.id ?? null,
          }),
        );
        return true;
      }

      // Local / static fallback: still runs rule guard + Supabase Edge Groq Moderation when available
      setSending(true);
      try {
        const localResult = runRuleModeration(body);
        let modResult: ModerationResult = localResult;
        if (localResult.decision === "allow") {
          const edgeResult = await moderateViaSupabaseEdge(
            body,
            activeChannelRef.current,
          );
          if (edgeResult) modResult = edgeResult;
        }

        const logItem: ModerationLogEntry = {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          channelId: activeChannelRef.current,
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
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          channelId: activeChannelRef.current,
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

        const store = { ...fallbackStoreRef.current };
        const nextList = [...(store[activeChannelRef.current] || []), msg];
        store[activeChannelRef.current] = nextList;
        fallbackStoreRef.current = store;
        saveFallbackMessages(store);
        setMessages(nextList);
        setChannelCounts(computeCounts(store));
        bcRef.current?.postMessage({ type: "sync", messages: store });
        return true;
      } finally {
        setSending(false);
      }
    },
    [],
  );

  const toggleReaction = useCallback((messageId: string, emoji: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "message:react",
          channelId: activeChannelRef.current,
          messageId,
          emoji,
        }),
      );
      return;
    }

    const store = { ...fallbackStoreRef.current };
    const list = (store[activeChannelRef.current] || []).map((m) => {
      if (m.id !== messageId) return m;
      const reactions = { ...m.reactions };
      const current = reactions[emoji] || [];
      if (current.includes(clientIdRef.current)) {
        const next = current.filter((id) => id !== clientIdRef.current);
        if (next.length === 0) delete reactions[emoji];
        else reactions[emoji] = next;
      } else {
        reactions[emoji] = [...current, clientIdRef.current];
      }
      return { ...m, reactions };
    });
    store[activeChannelRef.current] = list;
    fallbackStoreRef.current = store;
    saveFallbackMessages(store);
    setMessages(list);
    bcRef.current?.postMessage({ type: "sync", messages: store });
  }, []);

  const togglePin = useCallback((messageId: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "message:pin",
          channelId: activeChannelRef.current,
          messageId,
        }),
      );
      return;
    }

    const store = { ...fallbackStoreRef.current };
    const list = (store[activeChannelRef.current] || []).map((m) =>
      m.id === messageId ? { ...m, pinned: !m.pinned } : m,
    );
    store[activeChannelRef.current] = list;
    fallbackStoreRef.current = store;
    saveFallbackMessages(store);
    setMessages(list);
    bcRef.current?.postMessage({ type: "sync", messages: store });
  }, []);

  const deleteMessage = useCallback((messageId: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "message:delete",
          channelId: activeChannelRef.current,
          messageId,
        }),
      );
      return;
    }

    const store = { ...fallbackStoreRef.current };
    const list = (store[activeChannelRef.current] || []).filter(
      (m) => !(m.id === messageId && m.authorId === clientIdRef.current),
    );
    store[activeChannelRef.current] = list;
    fallbackStoreRef.current = store;
    saveFallbackMessages(store);
    setMessages(list);
    setChannelCounts(computeCounts(store));
    bcRef.current?.postMessage({ type: "sync", messages: store });
  }, []);

  const reportMessage = useCallback((messageId: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: "message:report",
          channelId: activeChannelRef.current,
          messageId,
        }),
      );
      return;
    }
    setNotice("Đã ghi nhận báo cáo để hệ thống kiểm duyệt rà soát.");
  }, []);

  const clearRejection = useCallback(() => setRejection(null), []);
  const clearNotice = useCallback(() => setNotice(""), []);

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0];

  return {
    channels,
    activeChannel,
    activeChannelId,
    messages,
    channelCounts,
    profile,
    clientId,
    members,
    onlineCount,
    connectionState,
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
    clearRejection,
    clearNotice,
  };
}
