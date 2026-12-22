import { supabase } from "../cloud";
import { DISCORD_CHANNELS, type DiscordMessage } from "./discordTypes";
import { sanitizePeerMessage } from "./peerSafety";

/**
 * Saved history for the discussion room (Supabase functions in
 * supabase/migrations/202612150001_discussion_history.sql). Realtime broadcast
 * keeps nothing, so this is what lets every device see recent messages after a
 * refresh. Everything read back goes through the same sanitising and rule
 * moderation as a live message from another student.
 */

const TOKENS_KEY = "focus-buddy-discord-delete-tokens-v1";
const MAX_TOKENS = 300;

function readTokens(): [string, string][] {
  try {
    const parsed = JSON.parse(localStorage.getItem(TOKENS_KEY) || "[]") as unknown;
    return Array.isArray(parsed)
      ? parsed.filter(
          (e): e is [string, string] =>
            Array.isArray(e) && typeof e[0] === "string" && typeof e[1] === "string",
        )
      : [];
  } catch {
    return [];
  }
}

/** Ids of the messages this device has saved, newest last. */
export function savedMessageIds(): string[] {
  return readTokens().map(([id]) => id);
}

function writeTokens(tokens: [string, string][]): void {
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens.slice(-MAX_TOKENS)));
  } catch {
    /* storage full or blocked: the message just cannot be deleted later */
  }
}

function newToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Recent messages per channel, or null when the cloud is unavailable. */
export async function loadCloudHistory(): Promise<Record<string, DiscordMessage[]> | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc("fb_discussion_history");
    if (error || !data || typeof data !== "object" || Array.isArray(data)) return null;
    const byChannel = data as Record<string, unknown>;
    const result: Record<string, DiscordMessage[]> = {};
    for (const channel of DISCORD_CHANNELS) {
      const list = byChannel[channel.id];
      if (!Array.isArray(list)) continue;
      result[channel.id] = list
        .map((item) => sanitizePeerMessage(item, channel.id))
        .filter((m): m is DiscordMessage => !!m);
    }
    return result;
  } catch {
    return null;
  }
}

/** Save one of this student's messages. Failures are silent: the live room still works. */
export async function saveCloudMessage(message: DiscordMessage): Promise<boolean> {
  if (!supabase) return false;
  const token = newToken();
  try {
    const { error } = await supabase.rpc("fb_discussion_post", {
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
    if (error) return false;
    writeTokens([...readTokens(), [message.id, token]]);
    return true;
  } catch {
    return false;
  }
}

/** Remove one of this student's saved messages, if this device sent it. */
export async function deleteCloudMessage(messageId: string): Promise<boolean> {
  if (!supabase) return false;
  const tokens = readTokens();
  const entry = tokens.find(([id]) => id === messageId);
  if (!entry) return false;
  try {
    const { data, error } = await supabase.rpc("fb_discussion_delete", {
      p_id: messageId,
      p_delete_token: entry[1],
    });
    if (error) return false;
    writeTokens(tokens.filter(([id]) => id !== messageId));
    return data === true;
  } catch {
    return false;
  }
}
