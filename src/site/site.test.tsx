import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { BetaFlags } from "../foundation/beta";
import { menuSections } from "../shell/nav";
import { MANAGE_PATH } from "./line";
import ManagePage from "./ManagePage";
import "./Notices";
import { PLACES } from "./places";
import SiteLine from "./SiteLine";

const net = vi.hoisted(() => ({
  answers: {} as Record<string, unknown>,
  asked: [] as [string, Record<string, unknown>][],
  sent: [] as unknown[],
  look: () => {},
}));
vi.mock("../cloudConfig", async (real) => ({ ...(await real<object>()), cloudConfigured: true }));
vi.mock("../cloud", () => {
  const channel: Record<string, unknown> = {
    on: (_kind: string, _what: object, run: () => void) => ((net.look = run), channel),
    subscribe: () => channel,
    send: async (message: unknown) => void net.sent.push(message),
  };
  return {
    cloudConfigured: true,
    supabase: {
      channel: () => channel,
      removeChannel: () => {},
      auth: { getSession: async () => ({ data: { session: null } }) },
      rpc: async (name: string, args: Record<string, unknown> = {}) => {
        net.asked.push([name, args]);
        const answer = net.answers[name];
        return answer instanceof Error ? { data: null, error: { code: (answer as { code?: string }).code, message: answer.message } } : { data: answer ?? null, error: null };
      },
    },
  };
});

const call = { id: "call-1", alias: "Quản lý trang", body: "7 giờ tối nay cùng ngồi nhé", at: new Date().toISOString() };
const invited = { id: "note-1", kind: "invite", path: "/tap-trung-vang", title: null, sender: "Quản lý trang", at: new Date().toISOString() };
const added = { id: "note-2", kind: "class", path: null, title: "8A", sender: "Phạm Thu Hà", at: new Date().toISOString() };
const pulse = (more: object = {}) => ({ manager: false, restart: "r1", call: null, notes: [], ...more });
const called = (name: string) => net.asked.filter(([one]) => one === name).map(([, args]) => args);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
/** Lets time pass on the page, and whatever it has asked for come back. */
const wait = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
    await vi.dynamicImportSettled();
    await vi.advanceTimersByTimeAsync(0);
  });

let address = "";
function Address() {
  address = useLocation().pathname;
  return null;
}
const onClasses = vi.fn();
function Page({ session = false, free = !session, manage = false }: { session?: boolean; free?: boolean; manage?: boolean }) {
  return (
    <MemoryRouter initialEntries={["/hanh-trinh"]}>
      <div className="app">
        <Address />
        <SiteLine page="/hanh-trinh" account={null} session={session} free={free} onClasses={onClasses} />
        {manage && <ManagePage />}
      </div>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.useFakeTimers();
  Object.assign(net, { answers: { fb_pulse: pulse() }, asked: [], sent: [] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("shows a word to everybody on any page, and only once", async () => {
  net.answers.fb_pulse = pulse({ call });
  const page = render(<Page />);
  await wait(1300);
  expect(called("fb_pulse")).toMatchObject([{ p_page: "/hanh-trinh" }]);
  expect(screen.getByRole("alert").textContent).toContain("7 giờ tối nay cùng ngồi nhé");
  fireEvent.click(button("Cất thông báo"));
  expect(screen.queryByRole("alert")).toBeNull();
  page.unmount();
  render(<Page />);
  await wait(1300);
  expect(screen.queryByRole("alert")).toBeNull();
});

it("hears at once when a manager has done something, and otherwise every 45 seconds", async () => {
  render(<Page />);
  await wait(1300);
  await wait(4000);
  net.answers.fb_pulse = pulse({ call });
  act(() => net.look());
  await wait(700);
  expect(screen.getByRole("alert")).toBeTruthy();
  const before = called("fb_pulse").length;
  await wait(45_000);
  expect(called("fb_pulse").length).toBe(before + 1);
});

it("lets a session run on: only the word to everybody shows, the rest waits", async () => {
  net.answers.fb_pulse = pulse({ call, notes: [invited] });
  const page = render(<Page session />);
  await wait(1300);
  net.answers.fb_pulse = pulse({ call, notes: [invited], restart: "r2" });
  await wait(45_000);
  expect(screen.getByText("Quản lý trang nhắn cả trang")).toBeTruthy();
  expect(screen.queryByText(/mời em/)).toBeNull();
  expect(screen.queryByText("Trang sắp tải lại")).toBeNull();
  page.rerender(<Page />);
  await wait(0);
  expect(screen.getByText("Quản lý trang mời em")).toBeTruthy();
  expect(screen.getByText("Trang sắp tải lại")).toBeTruthy();
});

it("leads to where somebody was invited, and answers the server", async () => {
  net.answers.fb_pulse = pulse({ notes: [invited, added] });
  render(<Page />);
  await wait(1300);
  expect(screen.queryByText(/thêm vào lớp/)).toBeNull();
  fireEvent.click(button("Vào ngay"));
  await wait(0);
  expect(address).toBe("/tap-trung-vang");
  expect(called("fb_note_done")).toMatchObject([{ p_note: "note-1" }]);
  // One thing at a time: now the class.
  expect(screen.getByText("Em vừa được thêm vào lớp 8A của Phạm Thu Hà")).toBeTruthy();
  expect(onClasses).toHaveBeenCalled();
  fireEvent.click(button("Đã hiểu"));
  expect(screen.queryByText(/thêm vào lớp/)).toBeNull();
});

it("does not follow an invitation to somewhere it does not know", async () => {
  net.answers.fb_pulse = pulse({ notes: [{ ...invited, path: "https://example.com" }] });
  render(<Page />);
  await wait(1300);
  expect(screen.queryByRole("button", { name: "Vào ngay" })).toBeNull();
});

it("loads again only after a new mark, and counts down first", async () => {
  render(<Page />);
  await wait(1300);
  await wait(45_000);
  expect(screen.queryByText("Trang sắp tải lại")).toBeNull();
  await wait(4000);
  net.answers.fb_pulse = pulse({ restart: "r2" });
  act(() => net.look());
  await wait(700);
  expect(screen.getByText(/Còn 8 giây/)).toBeTruthy();
  for (const left of [7, 6, 5]) {
    await wait(1000);
    expect(screen.getByText(new RegExp(`Còn ${left} giây`))).toBeTruthy();
  }
});

it("stays silent on a server without this part", async () => {
  net.answers.fb_pulse = Object.assign(new Error("Could not find the function public.fb_pulse"), { code: "PGRST202" });
  render(<Page />);
  await wait(1300);
  await wait(120_000);
  expect(called("fb_pulse")).toHaveLength(1);
});

const person = (n: number, more: object = {}) => ({
  visit: `v-${n}`, account: `a-${n}`, role: "student", name: `Học sinh ${n}`, username: `hs${n}`, classes: [], page: "/thao-luan", since: new Date().toISOString(), me: false, ...more,
});
const school = {
  classes: [{ id: "c-1", name: "8A", teacher: "Phạm Thu Hà" }],
  students: [1, 2, 3].map((n) => ({ id: `a-${n}`, name: `Học sinh ${n}`, username: `hs${n}`, classes: n === 3 ? ["c-1"] : [] })),
};
const manage = async () => {
  net.answers = {
    fb_pulse: pulse({ manager: true }),
    // The first student has two pages open.
    fb_site_online: { people: [person(0, { me: true }), person(1), person(1, { visit: "v-1b" }), person(2), { ...person(9), account: null, role: "guest", name: null, username: null }], calls: [call] },
    fb_manage_classes: school,
    fb_site_invite: 3,
    fb_manage_class_add: 2,
  };
  render(<Page manage />);
  await wait(1300);
  await wait(0);
};

it("keeps the managers' page shut for everybody else", async () => {
  render(<Page manage />);
  await wait(1300);
  expect(screen.getByText(/Trang này dành cho người quản lý/)).toBeTruthy();
  expect(called("fb_site_online")).toEqual([]);
  const inMenu = (manager: boolean) => menuSections({} as BetaFlags, "student", manager).some((part) => part.pages.some((page) => page.to === MANAGE_PATH));
  expect([inMenu(false), inMenu(true)]).toEqual([false, true]);
});

it("counts people and not pages, and says where each of them is", async () => {
  await manage();
  const now = within(screen.getByRole("region", { name: "Quản lý trang" }));
  expect(now.getByText("4")).toBeTruthy();
  expect(now.getByText(/3 học sinh, 1 khách/)).toBeTruthy();
  const list = within(screen.getByRole("region", { name: "Ai đang ở đây" }));
  expect(list.getAllByText("Phòng thảo luận", { selector: ".mg-at" })).toHaveLength(3);
});

it("invites and adds to a class whoever is ticked", async () => {
  await manage();
  const list = within(screen.getByRole("region", { name: "Ai đang ở đây" }));
  fireEvent.click(list.getByRole("checkbox", { name: /Học sinh 1/ }));
  fireEvent.change(list.getByLabelText("Mời 1 người vào"), { target: { value: PLACES[0].places[1].path } });
  fireEvent.click(list.getByRole("button", { name: "Mời" }));
  await wait(0);
  expect(called("fb_site_invite")).toEqual([{ p_visits: ["v-1", "v-1b"], p_path: PLACES[0].places[1].path, p_sender: "Quản lý trang" }]);
  expect(list.getByRole("status").textContent).toContain("Đã gửi lời mời");
  // A guest has no account, so they are invited but not put into a class.
  fireEvent.click(list.getByRole("checkbox", { name: "Chọn tất cả" }));
  fireEvent.click(list.getByRole("button", { name: "Thêm" }));
  await wait(0);
  expect(called("fb_manage_class_add")).toEqual([{ p_class: "c-1", p_students: ["a-1", "a-2"] }]);
  expect(net.sent.length).toBeGreaterThan(0);
});

it("puts students who are not there into a class, and takes one out", async () => {
  await manage();
  const card = within(screen.getByRole("region", { name: "Xếp lớp" }));
  fireEvent.change(card.getByRole("searchbox"), { target: { value: "hoc sinh 2" } });
  fireEvent.click(card.getByRole("checkbox", { name: /Học sinh 2/ }));
  expect(card.queryByRole("checkbox", { name: /Học sinh 1/ })).toBeNull();
  fireEvent.click(card.getByRole("button", { name: "Thêm 1 em" }));
  await wait(0);
  expect(called("fb_manage_class_add")).toEqual([{ p_class: "c-1", p_students: ["a-2"] }]);
  fireEvent.click(card.getByRole("button", { name: "Đưa Học sinh 3 ra khỏi lớp 8A" }));
  await wait(0);
  expect(called("fb_manage_class_remove")).toEqual([{ p_class: "c-1", p_student: "a-3" }]);
});

it("restarts only after a second press, and tells every open page", async () => {
  await manage();
  fireEvent.click(button("Khởi động lại trang"));
  expect(called("fb_site_restart")).toEqual([]);
  net.sent = [];
  fireEvent.click(button("Khởi động lại"));
  await wait(0);
  expect(called("fb_site_restart")).toHaveLength(1);
  expect(net.sent).toEqual([{ type: "broadcast", event: "look", payload: {} }]);
});

it("sends a word to the whole site, and takes one down", async () => {
  await manage();
  const card = within(screen.getByRole("region", { name: "Nhắn cho cả trang" }));
  fireEvent.change(card.getByLabelText("Lời nhắn"), { target: { value: "  Vào học nhé " } });
  fireEvent.change(card.getByLabelText("Người gửi"), { target: { value: "Thầy Nam" } });
  fireEvent.click(card.getByRole("button", { name: "Nhắn cho mọi người" }));
  await wait(0);
  expect(called("fb_discussion_call")).toEqual([{ p_channel: "chung", p_alias: "Thầy Nam", p_body: "Vào học nhé" }]);
  fireEvent.click(card.getByRole("button", { name: "Gỡ" }));
  await wait(0);
  expect(called("fb_discussion_call_end")).toEqual([{ p_call: "call-1" }]);
});
