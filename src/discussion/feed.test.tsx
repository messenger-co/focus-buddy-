import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Discussion from "./Discussion";
import { QUIET, type Standing } from "./feed";

type Said = { id: string; authorId: string; body: string; channelId: string; reactions: Record<string, string[]>; pinned: boolean } & Record<string, unknown>;
/** A pretend server that keeps the room, and the line on which the browsers talk. */
const net = vi.hoisted(() => ({
  standing: {} as Record<string, unknown>,
  said: [] as Said[],
  removed: [] as string[],
  /** What the server answers to the next change, when it says no. */
  no: "",
  off: false,
  asked: [] as [string, Record<string, unknown>][],
  sent: [] as { event: string; payload: unknown }[],
  on: {} as Record<string, (message: { payload: unknown }) => void>,
  untracked: 0,
}));
vi.mock("../cloud", () => {
  const channel: Record<string, unknown> = {
    state: "joined",
    on: (_kind: string, { event }: { event: string }, run: (message: { payload: unknown }) => void) => ((net.on[event] = run), channel),
    subscribe: (run: (status: string) => void) => (setTimeout(() => run("SUBSCRIBED"), 0), channel),
    send: async (message: { event: string; payload: unknown }) => void net.sent.push(message),
    track: async () => "ok",
    untrack: async () => void net.untracked++,
    presenceState: () => ({}),
  };
  const forget = (gone: (one: Said) => boolean) => {
    net.removed.push(...net.said.filter(gone).map((one) => one.id));
    net.said = net.said.filter((one) => !gone(one));
  };
  const work: Record<string, (args: Record<string, unknown>) => unknown> = {
    fb_discussion_feed: (args) => ({ at: new Date().toISOString(), ...net.standing, removed: args.p_since ? net.removed : [], messages: net.standing.out ? [] : net.said }),
    fb_discussion_post: (args) =>
      net.said.push({
        id: String(args.p_id), authorId: String(args.p_author), body: String(args.p_body), channelId: String(args.p_channel), alias: args.p_alias, className: args.p_class,
        buddy: args.p_buddy, replyTo: args.p_reply, createdAt: new Date().toISOString(), reactions: {}, pinned: false, mine: true, writer: "w-me", manager: net.standing.manager,
      }),
    fb_discussion_remove: (args) => forget((one) => one.id === args.p_id),
    fb_discussion_delete: (args) => (forget((one) => one.id === args.p_id), true),
    fb_discussion_react: (args) => {
      const one = net.said.find((m) => m.id === args.p_id)!;
      const kind = String(args.p_kind);
      const who = String(args.p_author);
      const list = one.reactions[kind] ?? [];
      one.reactions = { ...one.reactions, [kind]: list.includes(who) ? list.filter((id) => id !== who) : [...list, who] };
    },
    fb_discussion_pin: (args) => void (net.said.find((m) => m.id === args.p_id)!.pinned = args.p_on === true),
    fb_discussion_send_out: (args) => {
      net.standing = { ...net.standing, outside: [args.p_author], people: [{ author: args.p_author, alias: args.p_alias, until: null }] };
      if (args.p_wipe) forget((one) => one.authorId === args.p_author);
    },
  };
  return {
    apiBaseUrl: "",
    apiConfigured: false,
    cloudConfigured: true,
    supabase: {
      channel: () => channel,
      removeChannel: () => {},
      auth: { getSession: async () => ({ data: { session: null } }) },
      functions: { invoke: async () => ({ data: null, error: new Error("off") }) },
      rpc: async (name: string, args: Record<string, unknown> = {}) => {
        net.asked.push([name, args]);
        if (net.off) return { data: null, error: { message: "off" } };
        if (net.no && name !== "fb_discussion_feed") return { data: null, error: { message: net.no } };
        return { data: work[name]?.(args) ?? null, error: null };
      },
    },
  };
});

let minute = 30;
const said = (id: string, body: string, who = "vy", more: Partial<Said> = {}): Said => ({
  id, body, authorId: `visit-${who}-01`, writer: `w-${who}`, channelId: "tu-hoc", alias: who === "vy" ? "Khánh Vy" : "Hoài An", className: "8B", buddy: "cat", replyTo: null,
  createdAt: new Date(Date.now() - minute-- * 60_000).toISOString(), reactions: {}, pinned: false, mine: false, manager: false, ...more,
});
const open = async (standing: Partial<Standing> = {}, path = "/thao-luan?phong=tu-hoc") => {
  net.standing = { ...QUIET, ...standing };
  render(
    <MemoryRouter initialEntries={[path]}>
      <Discussion openAccount={() => {}} />
    </MemoryRouter>,
  );
  await waitFor(() => expect(called("fb_discussion_feed").length).toBeGreaterThan(0));
  await act(async () => {});
};
// The room first looks for other servers, which takes a moment on a busy computer.
configure({ asyncUtilTimeout: 5000 });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const field = () => screen.getByRole("textbox", { name: /^Nhắn vào phòng/ }) as HTMLTextAreaElement;
const called = (name: string) => net.asked.filter(([one]) => one === name).map(([, args]) => args);
const write = (text: string) => {
  fireEvent.change(field(), { target: { value: text } });
  fireEvent.click(button(/^Gửi/));
};
const tell = (event: string, payload: unknown = {}) => act(async () => net.on[event]({ payload }));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("focus-buddy-discord-profile-v1", JSON.stringify({ alias: "Minh 8A", className: "8A", buddy: "fox", status: "focusing", configured: true }));
  vi.stubGlobal("WebSocket", undefined);
  vi.stubGlobal("fetch", async () => { throw new TypeError("off"); });
  minute = 30;
  Object.assign(net, { said: [said("tin-vy-01", "Chào cả nhà"), said("tin-vy-02", "Mình học Toán")], removed: [], no: "", off: false, asked: [], sent: [], on: {}, untracked: 0 });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("sends through the server, and tells the others to look again without saying what", async () => {
  await open();
  await screen.findByText("Chào cả nhà");
  write("Mình cũng học đây");
  await waitFor(() => expect(field().value).toBe(""));
  expect(called("fb_discussion_post")).toMatchObject([{ p_channel: "tu-hoc", p_alias: "Minh 8A", p_body: "Mình cũng học đây" }]);
  expect(screen.getByText("Mình cũng học đây").closest("[data-own]")).toBeTruthy();
  await waitFor(() => expect(net.sent.filter((one) => one.event !== "typing")).toEqual([{ type: "broadcast", event: "room:changed", payload: {} }]));
});

it("gives the words back when the server does not take them", async () => {
  await open();
  await screen.findByText("Chào cả nhà");
  net.no = "too many messages";
  write("Mình cũng học đây");
  await screen.findByText(/Em gửi hơi nhanh/);
  expect(field().value).toBe("Mình cũng học đây");
  expect(within(screen.getByRole("log")).queryByText("Mình cũng học đây")).toBeNull();
});

it("never shows what another browser only claims was said", async () => {
  await open();
  await screen.findByText("Chào cả nhà");
  await tell("message:created", { channelId: "tu-hoc", message: said("tin-gia-01", "Mình giả làm Vy đây") });
  await tell("message:updated", { channelId: "tu-hoc", message: said("tin-vy-01", "Vy chưa từng nói câu này") });
  net.said.push(said("tin-an-01", "Mình là An", "an"));
  await tell("room:changed");
  await screen.findByText("Mình là An");
  expect(screen.queryByText("Mình giả làm Vy đây")).toBeNull();
  expect(screen.getByText("Chào cả nhà")).toBeTruthy();
  // After the first time only the news is asked for.
  const since = called("fb_discussion_feed").map((args) => args.p_since);
  expect(since[0]).toBeNull();
  expect(since.slice(1).every((one) => typeof one === "string")).toBe(true);
});

it("keeps a thank-you and a pin on the server, and takes back what it refuses", async () => {
  await open();
  const more = async () => fireEvent.click((await screen.findAllByRole("button", { name: /tin của Khánh Vy/ }))[0]);
  await more();
  fireEvent.click(button("Cảm ơn"));
  await waitFor(() => expect(button("Cảm ơn: 1 bạn").getAttribute("aria-pressed")).toBe("true"));
  expect(called("fb_discussion_react")).toMatchObject([{ p_id: "tin-vy-01" }]);
  await more();
  fireEvent.click(button("Ghim"));
  await waitFor(() => expect(called("fb_discussion_pin")).toMatchObject([{ p_id: "tin-vy-01", p_on: true }]));
  await screen.findByRole("button", { name: /^Tin đã ghim/ });
  net.no = "busy";
  fireEvent.click(button("Cảm ơn: 1 bạn"));
  await waitFor(() => expect(called("fb_discussion_react")).toHaveLength(2));
  expect(await screen.findByRole("button", { name: "Cảm ơn: 1 bạn" })).toBeTruthy();
});

it("knows a student's own words on another device, and takes them back from there", async () => {
  net.said.push(said("tin-em-01", "Mình nhắn từ điện thoại", "an", { mine: true }));
  await open();
  const mine = await screen.findByText("Mình nhắn từ điện thoại");
  expect(mine.closest("[data-own]")).toBeTruthy();
  fireEvent.click(button(/tin của em/));
  fireEvent.click(button("Xóa"));
  fireEvent.click(button("Xóa thật nhé?"));
  await waitFor(() => expect(screen.queryByText("Mình nhắn từ điện thoại")).toBeNull());
  expect(called("fb_discussion_delete")).toMatchObject([{ p_id: "tin-em-01" }]);
});

it("hides somebody for good, also when they come back as another visit", async () => {
  await open();
  await screen.findByText("Chào cả nhà");
  fireEvent.click(screen.getAllByRole("button", { name: /tin của Khánh Vy/ })[0]);
  fireEvent.click(button("Báo và ẩn bạn này"));
  net.said.push(said("tin-vy-03", "Mình lại vào đây", "vy", { authorId: "visit-vy-02" }), said("tin-an-01", "Mình là An", "an"));
  await tell("room:changed");
  await screen.findByText("Mình là An");
  for (const text of ["Chào cả nhà", "Mình học Toán", "Mình lại vào đây"]) expect(screen.queryByText(text)).toBeNull();
});

it("says in the list who wrote last, and how much is new", async () => {
  localStorage.setItem("focus-buddy-discussion-seen-v1", JSON.stringify({ since: new Date(Date.now() - 3_600_000).toISOString() }));
  await open({}, "/thao-luan");
  const row = await screen.findByRole("link", { name: /^Bàn tự học/ });
  await waitFor(() => expect(row.textContent).toContain("Khánh Vy: Mình học Toán"));
  expect(row.textContent).toContain(", 2 tin mới");
  fireEvent.click(row);
  await waitFor(() => expect(row.textContent).not.toContain("tin mới"));
});

it("promises nothing without a network", async () => {
  net.off = true;
  await open();
  await screen.findByRole("button", { name: "Ngoại tuyến" });
  write("Mình cũng học đây");
  await screen.findByText(/Có mạng rồi em thử lại/);
  expect(field().value).toBe("Mình cũng học đây");
  expect(called("fb_discussion_post")).toEqual([]);
});

it("gives a student no power over others", async () => {
  await open();
  fireEvent.click(await screen.findByText("Chào cả nhà"));
  expect(button("Báo và ẩn bạn này")).toBeTruthy();
  for (const name of ["Xóa", "Mời ra khỏi phòng", "Quản lý phòng"]) expect(screen.queryByRole("button", { name })).toBeNull();
});

it("marks a manager only when the server says so", async () => {
  net.said = [said("tin-vy-01", "Chào cả nhà", "vy", { roleLabel: "Quản lý" }), said("tin-an-01", "Nhớ nộp bài nhé", "an", { manager: true })];
  await open();
  await screen.findByText("Chào cả nhà");
  const marks = within(screen.getByRole("log")).getAllByText("Quản lý");
  expect(marks).toHaveLength(1);
  expect(marks[0].closest(".tl-by")!.textContent).toContain("Hoài An");
});

it("lets a manager delete any message, and tells the others to look again", async () => {
  await open({ manager: true });
  fireEvent.click(await screen.findByText("Chào cả nhà"));
  fireEvent.click(button("Xóa"));
  fireEvent.click(button("Xóa thật nhé?"));
  await waitFor(() => expect(screen.queryByText("Chào cả nhà")).toBeNull());
  expect(screen.getByText("Mình học Toán")).toBeTruthy();
  expect(called("fb_discussion_remove")).toEqual([{ p_id: "tin-vy-01" }]);
  await waitFor(() => expect(net.sent.some((one) => one.event === "room:changed")).toBe(true));
});

it("sends somebody out for a while, with everything they said", async () => {
  await open({ manager: true });
  fireEvent.click(await screen.findByText("Chào cả nhà"));
  fireEvent.click(button("Mời ra khỏi phòng"));
  fireEvent.click(screen.getByRole("checkbox", { name: /Xóa luôn mọi tin/ }));
  fireEvent.click(button("1 ngày"));
  await screen.findByRole("button", { name: "Cho vào lại" });
  expect(called("fb_discussion_send_out")).toEqual([{ p_author: "visit-vy-01", p_alias: "Khánh Vy", p_hours: 24, p_wipe: true }]);
  expect(screen.queryByText("Mình học Toán")).toBeNull();
});

it("lets a manager call everybody from the room", async () => {
  await open({ manager: true });
  fireEvent.click(await screen.findByRole("button", { name: "Quản lý phòng" }));
  const panel = within(screen.getByRole("region", { name: "Quản lý phòng" }));
  fireEvent.change(panel.getByRole("textbox"), { target: { value: " Vào học nhé " } });
  fireEvent.click(panel.getByRole("button", { name: "Báo cho mọi người" }));
  await panel.findByText("Đã báo cho mọi người, trên mọi trang.");
  expect(called("fb_discussion_call")).toMatchObject([{ p_alias: "Minh 8A", p_body: "Vào học nhé" }]);
});

it("closes the room for whoever is out", async () => {
  await open({ out: { until: null } });
  expect(await screen.findByText("Em đang ở ngoài phòng thảo luận")).toBeTruthy();
  expect(screen.queryByRole("log")).toBeNull();
  expect(net.untracked).toBeGreaterThan(0);
  // Let in again, they read everything from the start.
  net.standing = { ...QUIET };
  await tell("room:changed");
  await screen.findByText("Chào cả nhà");
  await waitFor(() => expect(called("fb_discussion_feed").filter((args) => args.p_since === null)).toHaveLength(2));
});
