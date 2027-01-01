import { supabase } from "../cloud";

/**
 * Looking after the discussion room (supabase/migrations/202701010001_discussion_manager.sql).
 * The room runs from browser to browser, so who is a manager, who is out and which messages are
 * gone is only ever read from the server. A broadcast says no more than "look again".
 */
export type Call = { id: string; channelId: string; alias: string; body: string; at: string };
export type Outsider = { author: string; alias: string; until: string | null };
export type RoomState = {
  manager: boolean;
  /** This student is out of the room, until then or until a manager lets them in. */
  out: { until: string | null } | null;
  outside: string[];
  removed: string[];
  call: Call | null;
  people: Outsider[];
};
export const QUIET: RoomState = { manager: false, out: null, outside: [], removed: [], call: null, people: [] };
export const CALL_MAX = 300;
/** How long somebody can be sent out for; `null` is until they are let in. */
export const TIMES: readonly { hours: number | null; label: string }[] = [
  { hours: 1, label: "1 giờ" },
  { hours: 24, label: "1 ngày" },
  { hours: 168, label: "1 tuần" },
  { hours: null, label: "Tới khi cho vào lại" },
];

const texts = (list: unknown): string[] => (Array.isArray(list) ? list.filter((one) => typeof one === "string") : []);

/** Null when the server cannot say, or does not know the function yet: the room then works as before. */
export async function readRoom(author: string): Promise<RoomState | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc("fb_discussion_room", { p_author: author });
    if (error || !data || typeof data !== "object") return null;
    const state = data as Partial<RoomState>;
    return {
      manager: state.manager === true,
      out: state.out ? { until: state.out.until ?? null } : null,
      outside: texts(state.outside),
      removed: texts(state.removed),
      call: state.call && typeof state.call.body === "string" ? state.call : null,
      people: Array.isArray(state.people) ? state.people : [],
    };
  } catch {
    return null;
  }
}

async function order(name: string, asked: Record<string, unknown>): Promise<boolean> {
  if (!supabase) return false;
  try {
    return !(await supabase.rpc(name, asked)).error;
  } catch {
    return false;
  }
}
export const removeAnyMessage = (id: string) => order("fb_discussion_remove", { p_id: id });
export const sendOut = (author: string, alias: string, hours: number | null, wipe: boolean) =>
  order("fb_discussion_send_out", { p_author: author, p_alias: alias, p_hours: hours, p_wipe: wipe });
export const letIn = (author: string) => order("fb_discussion_let_in", { p_author: author });
export const callAll = (channelId: string, alias: string, body: string) =>
  order("fb_discussion_call", { p_channel: channelId, p_alias: alias, p_body: body });

/** "tới 15:30 hôm nay", or what it takes when no time was set. */
export const untilText = (until: string | null): string =>
  until ? `tới ${new Date(until).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}` : "tới khi được cho vào lại";

const SEEN_KEY = "focus-buddy-discussion-call-v1";
export const seenCall = (): string => {
  try {
    return localStorage.getItem(SEEN_KEY) ?? "";
  } catch {
    return "";
  }
};
export function markCall(id: string): void {
  try {
    localStorage.setItem(SEEN_KEY, id);
  } catch {
    /* It shows once more on the next visit. */
  }
}

/** Two short notes. Silent where the browser does not allow a sound yet. */
export function ring(): void {
  try {
    const audio = new AudioContext();
    if (audio.state !== "running") return void audio.close();
    for (const [i, pitch] of [660, 880].entries()) {
      const note = audio.createOscillator();
      const loud = audio.createGain();
      const at = audio.currentTime + i * 0.18;
      note.frequency.value = pitch;
      loud.gain.setValueAtTime(0.12, at);
      loud.gain.exponentialRampToValueAtTime(0.001, at + 0.34);
      note.connect(loud).connect(audio.destination);
      note.start(at);
      note.stop(at + 0.36);
    }
    window.setTimeout(() => void audio.close(), 900);
  } catch {
    /* No sound here. */
  }
}
