import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Discussion from "./Discussion";
import type { RoomState } from "./manage";

/** A pretend server, and the line on which the browsers talk. */
const net = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
  history: {} as Record<string, unknown>,
  asked: [] as [string, Record<string, unknown>][],
  sent: [] as { event: string; payload: unknown }[],
  on: {} as Record<string, (message: { payload: unknown }) => void>,
  untracked: 0,
}));
vi.mock("../cloud", () => {
  const channel: Record<string, unknown> = {
    on: (_kind: string, { event }: { event: string }, run: (message: { payload: unknown }) => void) => ((net.on[event] = run), channel),
    subscribe: (run: (status: string) => void) => (setTimeout(() => run("SUBSCRIBED"), 0), channel),
    send: async (message: { event: string; payload: unknown }) => void net.sent.push(message),
    track: async () => "ok",
    untrack: async () => void net.untracked++,
    presenceState: () => ({}),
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
        if (name === "fb_discussion_room") return { data: net.state, error: null };
        if (name === "fb_discussion_history") return { data: net.history, error: null };
        if (name === "fb_discussion_remove") net.state = { ...net.state, removed: [args.p_id] };
        if (name === "fb_discussion_send_out") net.state = { ...net.state, outside: [args.p_author], people: [{ author: args.p_author, alias: args.p_alias, until: null }] };
        return { data: null, error: null };
      },
    },
  };
});

const message = (id: string, body: string, authorId = "visit-vy-01") => ({
  id, body, authorId, channelId: "tu-hoc", alias: "Khánh Vy", className: "8B", buddy: "cat", replyTo: null, createdAt: new Date(Date.now() - 60_000).toISOString(),
});
const quiet: RoomState = { manager: false, out: null, outside: [], removed: [], call: null, people: [] };
const open = async (state: Partial<RoomState>) => {
  net.state = { ...quiet, ...state };
  render(
    <MemoryRouter initialEntries={["/thao-luan?phong=tu-hoc"]}>
      <Discussion openAccount={() => {}} />
    </MemoryRouter>,
  );
  await waitFor(() => expect(net.asked.some(([name]) => name === "fb_discussion_room")).toBe(true));
  await act(async () => {});
};
// The room first looks for other servers, which takes a moment on a busy computer.
configure({ asyncUtilTimeout: 5000 });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const called = (name: string) => net.asked.filter(([one]) => one === name).map(([, args]) => args);

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("WebSocket", undefined);
  vi.stubGlobal("fetch", async () => { throw new TypeError("off"); });
  Object.assign(net, { asked: [], sent: [], on: {}, untracked: 0, history: { "tu-hoc": [message("tin-vy-01", "Chào cả nhà"), message("tin-vy-02", "Mình học Toán")] } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("gives a student no power over others", async () => {
  await open({});
  fireEvent.click(await screen.findByText("Chào cả nhà"));
  expect(button("Báo và ẩn bạn này")).toBeTruthy();
  for (const name of ["Xóa", "Mời ra khỏi phòng", "Quản lý phòng"]) expect(screen.queryByRole("button", { name })).toBeNull();
});

it("lets a manager delete any message, and tells the others to look again", async () => {
  await open({ manager: true });
  fireEvent.click(await screen.findByText("Chào cả nhà"));
  fireEvent.click(button("Xóa"));
  fireEvent.click(button("Xóa thật nhé?"));
  await waitFor(() => expect(screen.queryByText("Chào cả nhà")).toBeNull());
  expect(screen.getByText("Mình học Toán")).toBeTruthy();
  expect(called("fb_discussion_remove")).toEqual([{ p_id: "tin-vy-01" }]);
  expect(net.sent.some((one) => one.event === "room:changed")).toBe(true);
});

it("sends somebody out for a while, and no longer hears them", async () => {
  await open({ manager: true });
  fireEvent.click(await screen.findByText("Chào cả nhà"));
  fireEvent.click(button("Mời ra khỏi phòng"));
  fireEvent.click(screen.getByRole("checkbox", { name: /Xóa luôn mọi tin/ }));
  fireEvent.click(button("1 ngày"));
  await screen.findByRole("button", { name: "Cho vào lại" });
  expect(called("fb_discussion_send_out")).toEqual([{ p_author: "visit-vy-01", p_alias: "Khánh Vy", p_hours: 24, p_wipe: true }]);
  act(() => net.on["message:created"]({ payload: { channelId: "tu-hoc", message: message("tin-vy-03", "Mình vẫn ở đây") } }));
  act(() => net.on["message:created"]({ payload: { channelId: "tu-hoc", message: message("tin-an-01", "Mình là An", "visit-an-01") } }));
  expect(screen.queryByText("Mình vẫn ở đây")).toBeNull();
  expect(screen.getByText("Mình là An")).toBeTruthy();
});

it("calls everybody in the room", async () => {
  await open({ manager: true });
  fireEvent.click(await screen.findByRole("button", { name: "Quản lý phòng" }));
  const panel = within(screen.getByRole("region", { name: "Quản lý phòng" }));
  fireEvent.change(panel.getByRole("textbox"), { target: { value: " Vào học nhé " } });
  fireEvent.click(panel.getByRole("button", { name: "Báo cho mọi người" }));
  await panel.findByText("Đã báo cho mọi người.");
  expect(called("fb_discussion_call")).toMatchObject([{ p_channel: "tu-hoc", p_body: "Vào học nhé" }]);
});

it("shows a call until it is put away, and only once", async () => {
  const call = { id: "call-1", channelId: "toan", alias: "Quản lý", body: "Vào học nhé", at: new Date().toISOString() };
  await open({ call });
  expect((await screen.findByRole("alert")).textContent).toContain("Vào học nhé");
  fireEvent.click(button("Cất lời nhắn"));
  cleanup();
  await open({ call });
  expect(screen.queryByText("Vào học nhé")).toBeNull();
});

it("closes the room for whoever is out", async () => {
  await open({ out: { until: null } });
  expect(await screen.findByText("Em đang ở ngoài phòng thảo luận")).toBeTruthy();
  expect(screen.queryByRole("log")).toBeNull();
  expect(net.untracked).toBeGreaterThan(0);
});
