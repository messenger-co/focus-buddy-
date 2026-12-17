/**
 * "Con canh giờ cho bố mẹ": a family room for Golden sessions. The student's
 * device opens a room under a 4-digit code and a parent joins with the code on
 * their own device. The student's session is the clock for both of them.
 *
 * Members share only their role and where they are in the session, as
 * Supabase Realtime presence on a public channel: no name, no task, no answers.
 * Presence is not written to the database. Anyone who types the same code can
 * enter the room, so the student's screen shows how many parent devices are in
 * it, and a new code is one tap away.
 */

export const FAMILY_CHANNEL_PREFIX = "golden-family-";
const STORE_KEYS = { child: "focus-buddy-family-room-v1", parent: "focus-buddy-family-join-v1" } as const;
/** A saved room is reopened after a reload for this long. */
const ROOM_TTL_MS = 4 * 60 * 60 * 1000;
const MAX_CODE_TRIES = 5;

export type Role = "child" | "parent";
export type ChildStage = "prepare" | "work" | "done";
/** pending: not answered yet; done: finished without the phone; phone: picked the phone up; stopped: left the session early. */
export type ParentResult = "pending" | "done" | "phone" | "stopped";
export type ChildMeta = { role: "child"; round: number; stage: ChildStage; endedEarly: boolean };
export type ParentMeta = { role: "parent"; round: number; ready: boolean; result: ParentResult };
export type Meta = ChildMeta | ParentMeta;
export type Member = Meta & { key: string };
export type FamilyOutcome = "both-done" | "not-both";

export type RoomStatus = "idle" | "connecting" | "live" | "error";
export type RoomState = {
  role: Role;
  code: string | null;
  status: RoomStatus;
  self: Meta | null;
  /** Everyone else in the room, as last reported. */
  others: Member[];
  /** Child: the round in which a parent device was seen in the room. */
  parentSeenRound: number | null;
};

export type RoomHandlers = {
  onSync: (members: Member[]) => void;
  onStatus: (status: "live" | "error") => void;
};
export type RoomConnection = { track: (meta: Meta) => void; close: () => void };
export type RoomTransport = (code: string, key: string, handlers: RoomHandlers) => RoomConnection;

const STAGES: readonly ChildStage[] = ["prepare", "work", "done"];
const RESULTS: readonly ParentResult[] = ["pending", "done", "phone", "stopped"];
export const CODE_PATTERN = /^\d{4}$/;

/** Presence comes from any device that knows the code, so it is read strictly. */
export function parseMember(key: string, raw: unknown): Member | null {
  if (!raw || typeof raw !== "object" || typeof key !== "string" || !key || key.length > 64) return null;
  const r = raw as Record<string, unknown>;
  const round = typeof r.round === "number" && Number.isInteger(r.round) && r.round >= 1 && r.round <= 999 ? r.round : 0;
  if (!round) return null;
  if (r.role === "child" && STAGES.includes(r.stage as ChildStage))
    return { key, role: "child", round, stage: r.stage as ChildStage, endedEarly: r.endedEarly === true };
  if (r.role === "parent" && RESULTS.includes(r.result as ParentResult))
    return { key, role: "parent", round, ready: r.ready === true, result: r.result as ParentResult };
  return null;
}

type Channel = {
  on: (type: "presence", filter: { event: "sync" }, callback: () => void) => unknown;
  subscribe: (callback: (status: string) => void) => unknown;
  presenceState: () => Record<string, unknown[]>;
  track: (meta: Record<string, unknown>) => Promise<unknown>;
};
type RealtimeClient = {
  channel: (name: string, opts: { config: { presence: { key: string } } }) => unknown;
  removeChannel: (channel: never) => Promise<unknown>;
};

/** Presence on a Supabase Realtime channel named after the code. */
export function supabaseRoomTransport(client: RealtimeClient): RoomTransport {
  return (code, key, { onSync, onStatus }) => {
    const channel = client.channel(FAMILY_CHANNEL_PREFIX + code, { config: { presence: { key } } }) as Channel;
    let meta: Meta | null = null;
    let live = false;
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      onSync(
        Object.entries(state).flatMap(([k, metas]) => {
          const m = Array.isArray(metas) ? parseMember(k, metas[metas.length - 1]) : null;
          return m ? [m] : [];
        }),
      );
    });
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        live = true;
        onStatus("live");
        // A rejoin after the phone slept starts without presence: send it again.
        if (meta) void channel.track(meta).catch(() => undefined);
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        live = false;
        onStatus("error");
      }
    });
    return {
      track(next) {
        meta = next;
        if (live) void channel.track(next).catch(() => undefined);
      },
      close() {
        void client.removeChannel(channel as never).catch(() => undefined);
      },
    };
  };
}

export function randomCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10_000;
  return String(n).padStart(4, "0");
}

const randomKey = () => crypto.randomUUID();

/** The parents in the child's current round. */
export function parentsIn(state: Pick<RoomState, "others">, round: number): ParentMeta[] {
  return state.others.filter((m): m is Member & ParentMeta => m.role === "parent" && m.round === round);
}

/** The child in the room; with two (a code clash) the parent follows the first by key. */
export function childIn(state: Pick<RoomState, "others">): (Member & ChildMeta) | null {
  const kids = state.others
    .filter((m): m is Member & ChildMeta => m.role === "child")
    .sort((a, b) => a.key.localeCompare(b.key));
  return kids[0] ?? null;
}

/** A family session counts only when both finished: the student did the full session and a parent finished without the phone. */
export function familyOutcome(parents: readonly ParentMeta[], childEndedEarly: boolean): FamilyOutcome {
  const parentDone = parents.some((p) => p.result === "done") && !parents.some((p) => p.result === "phone" || p.result === "stopped");
  return !childEndedEarly && parentDone ? "both-done" : "not-both";
}

export type FamilyRoom = {
  getState: () => RoomState;
  subscribe: (listener: () => void) => () => void;
  /** Child: open a room under a new code. */
  create: () => void;
  /** Parent: join the room with this code. */
  join: (code: string) => void;
  /** Connect again after an error, with the same code. */
  retry: () => void;
  leave: () => void;
  /** Child: report the stage of the session. Back to "prepare" after "done" starts a new round. */
  setChild: (stage: ChildStage, endedEarly: boolean) => void;
  /** Parent: report readiness or the result of this round. */
  setParent: (patch: Partial<Pick<ParentMeta, "ready" | "result">>) => void;
};

type Saved = { code: string; key: string; self: Meta; at: number };

export function createFamilyRoom(
  role: Role,
  transport: RoomTransport | null,
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
  now: () => number = Date.now,
  makeCode: () => string = randomCode,
): FamilyRoom {
  const listeners = new Set<() => void>();
  let state: RoomState = { role, code: null, status: "idle", self: null, others: [], parentSeenRound: null };
  let conn: RoomConnection | null = null;
  let key = "";
  let tries = 0;
  let firstSync = false;
  // Each open() starts a new generation; late events from a closed connection are dropped.
  let gen = 0;

  const emit = (next: Partial<RoomState>) => {
    state = { ...state, ...next };
    listeners.forEach((l) => l());
  };
  const save = () => {
    try {
      if (state.code && state.self)
        storage?.setItem(STORE_KEYS[role], JSON.stringify({ code: state.code, key, self: state.self, at: now() } satisfies Saved));
      else storage?.removeItem(STORE_KEYS[role]);
    } catch {
      /* storage may be blocked; the room still works until the page closes */
    }
  };

  const onSync = (mine: number, members: Member[]) => {
    if (mine !== gen) return;
    const others = members.filter((m) => m.key !== key);
    const self = state.self;
    // A brand-new child room that finds another child already there picked a code in use.
    if (role === "child" && !firstSync) {
      firstSync = true;
      if (others.some((m) => m.role === "child") && tries < MAX_CODE_TRIES) {
        open(makeCode(), randomKey(), { role: "child", round: 1, stage: "prepare", endedEarly: false });
        return;
      }
    }
    firstSync = true;
    let parentSeenRound = state.parentSeenRound;
    if (role === "child" && self && parentsIn({ others }, self.round).length) parentSeenRound = self.round;
    emit({ others, parentSeenRound });
    // A parent follows the child's round, and starts each new round unanswered.
    if (role === "parent" && self?.role === "parent") {
      const child = childIn({ others });
      if (child && child.round !== self.round) setSelf({ role: "parent", round: child.round, ready: false, result: "pending" });
    }
  };

  const setSelf = (self: Meta) => {
    emit({ self });
    conn?.track(self);
    save();
  };

  const open = (code: string, k: string, self: Meta, restored = false) => {
    conn?.close();
    conn = null;
    if (!transport) return;
    key = k;
    firstSync = restored; // a restored room keeps its code, so no clash check
    tries += 1;
    const mine = ++gen;
    emit({ code, status: "connecting", self, others: [], parentSeenRound: restored ? state.parentSeenRound : null });
    const next = transport(code, key, {
      onSync: (members) => onSync(mine, members),
      onStatus: (status) => {
        if (mine === gen) emit({ status });
      },
    });
    if (mine !== gen) {
      // A code clash seen while connecting has already moved the room to a new code.
      next.close();
      return;
    }
    conn = next;
    conn.track(self);
    save();
  };

  // Reopen a room saved before a reload.
  try {
    const raw = storage?.getItem(STORE_KEYS[role]);
    const saved = raw ? (JSON.parse(raw) as Partial<Saved>) : null;
    const self = saved?.self && typeof saved.key === "string" ? parseMember(saved.key, saved.self) : null;
    if (saved && self && self.role === role && typeof saved.code === "string" && CODE_PATTERN.test(saved.code) && now() - (saved.at ?? 0) < ROOM_TTL_MS) {
      const { key: savedKey, ...meta } = self;
      open(saved.code, savedKey, meta as Meta, true);
    } else if (raw) storage?.removeItem(STORE_KEYS[role]);
  } catch {
    /* a broken save just means no room to reopen */
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    create() {
      if (role !== "child") return;
      tries = 0;
      open(makeCode(), randomKey(), { role: "child", round: 1, stage: "prepare", endedEarly: false });
    },
    join(code) {
      if (role !== "parent" || !CODE_PATTERN.test(code)) return;
      tries = 0;
      open(code, randomKey(), { role: "parent", round: 1, ready: false, result: "pending" });
    },
    retry() {
      if (state.code && state.self) open(state.code, key, state.self, true);
    },
    leave() {
      gen += 1;
      conn?.close();
      conn = null;
      emit({ code: null, status: "idle", self: null, others: [], parentSeenRound: null });
      save();
    },
    setChild(stage, endedEarly) {
      const self = state.self;
      if (role !== "child" || self?.role !== "child") return;
      const round = self.stage === "done" && stage === "prepare" ? self.round + 1 : self.round;
      const early = stage === "done" && endedEarly;
      if (round === self.round && stage === self.stage && early === self.endedEarly) return;
      setSelf({ role: "child", round, stage, endedEarly: early });
    },
    setParent(patch) {
      const self = state.self;
      if (role !== "parent" || self?.role !== "parent") return;
      setSelf({ ...self, ...patch });
    },
  };
}
