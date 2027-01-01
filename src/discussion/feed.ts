import { supabase } from "../cloud";
import type { DiscordMessage } from "./discordTypes";
import { sanitizePeerMessage } from "./peerSafety";

/**
 * What the server knows of the discussion room (supabase/migrations/202701010001_discussion_manager.sql
 * and 202701020001_site_and_talk.sql). Messages are only ever read from there, so nobody can speak in
 * another's name, and whoever is out of the room is out. What comes back still goes through the same
 * cleaning and the same rules as before.
 */
export type Outsider = { author: string; alias: string; until: string | null };
/** How the room stands for this student. */
export type Standing = {
  manager: boolean;
  /** This student is out of the room, until then or until a manager lets them in. */
  out: { until: string | null } | null;
  /** The visits of everybody who is out. */
  outside: string[];
  /** For managers: who is out, by name. */
  people: Outsider[];
};
export type Feed = Standing & { at: string; removed: string[]; messages: DiscordMessage[] };
export const QUIET: Standing = { manager: false, out: null, outside: [], people: [] };

const texts = (list: unknown): string[] => (Array.isArray(list) ? list.filter((one) => typeof one === "string") : []);

function messageOf(value: unknown): DiscordMessage | null {
  const raw = value as { channelId?: unknown; writer?: unknown; mine?: unknown; manager?: unknown } | null;
  const message = sanitizePeerMessage(raw, raw?.channelId);
  return (
    message && {
      ...message,
      writer: typeof raw!.writer === "string" ? raw!.writer : undefined,
      mine: raw!.mine === true || undefined,
      roleLabel: raw!.manager === true ? "Quản lý" : undefined,
    }
  );
}

/** What is new since `since`, or the last messages of every room. Null when the server cannot be reached. */
export async function readFeed(author: string, since: string | null): Promise<Feed | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc("fb_discussion_feed", { p_author: author, p_since: since });
    if (error || !data || typeof data !== "object") return null;
    const raw = data as Partial<Record<keyof Feed, unknown>>;
    if (typeof raw.at !== "string") return null;
    const out = raw.out as { until?: string | null } | null;
    return {
      at: raw.at,
      manager: raw.manager === true,
      out: out ? { until: out.until ?? null } : null,
      outside: texts(raw.outside),
      removed: texts(raw.removed),
      people: Array.isArray(raw.people) ? (raw.people as Outsider[]) : [],
      messages: Array.isArray(raw.messages) ? raw.messages.map(messageOf).filter((one) => one !== null) : [],
    };
  } catch {
    return null;
  }
}

async function order(name: string, asked: Record<string, unknown>): Promise<{ ok: boolean; why: string; data?: unknown }> {
  if (!supabase) return { ok: false, why: "off" };
  try {
    const { data, error } = await supabase.rpc(name, asked);
    return { ok: !error, why: error?.message ?? "", data };
  } catch {
    return { ok: false, why: "off" };
  }
}

// ---------------------------------------------------------------------------
// A student's own messages

const TOKENS_KEY = "focus-buddy-discord-delete-tokens-v1";
const MAX_TOKENS = 300;

function readTokens(): [string, string][] {
  try {
    const parsed = JSON.parse(localStorage.getItem(TOKENS_KEY) || "[]") as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((e): e is [string, string] => Array.isArray(e) && typeof e[0] === "string" && typeof e[1] === "string")
      : [];
  } catch {
    return [];
  }
}
/** Ids of the messages this device has sent, newest last. */
export const sentMessageIds = (): string[] => readTokens().map(([id]) => id);

function writeTokens(tokens: [string, string][]): void {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens.slice(-MAX_TOKENS)));
  } catch {
    /* Storage full or blocked: without an account the message cannot be taken back later. */
  }
}
function newToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type Sent = "sent" | "out" | "fast" | "off";
export async function post(message: DiscordMessage): Promise<Sent> {
  const token = newToken();
  const { ok, why } = await order("fb_discussion_post", {
    p_id: message.id,
    p_channel: message.channelId,
    p_author: message.authorId,
    p_alias: message.alias,
    p_class: message.className,
    p_buddy: message.buddy,
    p_body: message.body,
    p_reply: message.replyTo ?? null,
    p_delete_token: token,
  });
  if (!ok) return /out of the room/.test(why) ? "out" : /too many|busy/.test(why) ? "fast" : "off";
  writeTokens([...readTokens(), [message.id, token]]);
  return "sent";
}

/** From the device that sent it, or from any other on which the same account is signed in. */
export async function takeBack(id: string): Promise<boolean> {
  const tokens = readTokens();
  const { ok, data } = await order("fb_discussion_delete", { p_id: id, p_delete_token: tokens.find(([one]) => one === id)?.[1] ?? "" });
  if (ok && data === true) writeTokens(tokens.filter(([one]) => one !== id));
  return ok && data === true;
}

export const react = async (id: string, author: string, kind: string) => (await order("fb_discussion_react", { p_id: id, p_author: author, p_kind: kind })).ok;
export const pin = async (id: string, author: string, on: boolean) => (await order("fb_discussion_pin", { p_id: id, p_author: author, p_on: on })).ok;

// ---------------------------------------------------------------------------
// Managers

/** How long somebody can be sent out for; `null` is until they are let in. */
export const TIMES: readonly { hours: number | null; label: string }[] = [
  { hours: 1, label: "1 giờ" },
  { hours: 24, label: "1 ngày" },
  { hours: 168, label: "1 tuần" },
  { hours: null, label: "Tới khi cho vào lại" },
];
export const removeAny = async (id: string) => (await order("fb_discussion_remove", { p_id: id })).ok;
export const sendAway = async (author: string, alias: string, hours: number | null, wipe: boolean) =>
  (await order("fb_discussion_send_out", { p_author: author, p_alias: alias, p_hours: hours, p_wipe: wipe })).ok;
export const letBackIn = async (author: string) => (await order("fb_discussion_let_in", { p_author: author })).ok;

/** "tới 15:30 01/01", or what it takes when no time was set. */
export const untilText = (until: string | null): string =>
  until ? `tới ${new Date(until).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }).replace(/-/g, "/")}` : "tới khi được cho vào lại";
