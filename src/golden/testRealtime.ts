/**
 * Test helper: an in-memory stand-in for the part of Supabase Realtime that
 * family rooms use (channels with presence). Channels with the same name share
 * presence; every change is pushed to every joined channel at once.
 */
type Handler = () => void;
type FakeChannel = {
  name: string;
  key: string;
  joined: boolean;
  handlers: Handler[];
  on: (type: string, filter: unknown, callback: Handler) => FakeChannel;
  subscribe: (callback: (status: string) => void) => FakeChannel;
  presenceState: () => Record<string, unknown[]>;
  track: (meta: Record<string, unknown>) => Promise<string>;
};

export function fakeRealtime() {
  const presence = new Map<string, Map<string, Record<string, unknown>>>();
  const channels: FakeChannel[] = [];
  const room = (name: string) => {
    if (!presence.has(name)) presence.set(name, new Map());
    return presence.get(name)!;
  };
  const sync = (name: string) =>
    channels.filter((c) => c.name === name && c.joined).forEach((c) => c.handlers.forEach((h) => h()));

  const client = {
    channel(name: string, opts: { config: { presence: { key: string } } }) {
      const ch: FakeChannel = {
        name,
        key: opts.config.presence.key,
        joined: false,
        handlers: [],
        on(_type, _filter, callback) {
          ch.handlers.push(callback);
          return ch;
        },
        subscribe(callback) {
          ch.joined = true;
          callback("SUBSCRIBED");
          sync(name);
          return ch;
        },
        presenceState: () => Object.fromEntries([...room(name)].map(([k, meta]) => [k, [{ ...meta, presence_ref: "r" }]])),
        async track(meta) {
          room(name).set(ch.key, meta);
          sync(name);
          return "ok";
        },
      };
      channels.push(ch);
      return ch;
    },
    async removeChannel(channel: never) {
      const ch = channel as FakeChannel;
      ch.joined = false;
      room(ch.name).delete(ch.key);
      sync(ch.name);
      return "ok";
    },
  };
  return {
    client,
    /** Presence of every member in a room, as the server would hold it. */
    members: (code: string) => Object.fromEntries(room(`golden-family-${code}`)),
    /** A device that knows the code puts anything it likes into the room. */
    inject: (code: string, key: string, meta: Record<string, unknown>) => {
      room(`golden-family-${code}`).set(key, meta);
      sync(`golden-family-${code}`);
    },
  };
}
