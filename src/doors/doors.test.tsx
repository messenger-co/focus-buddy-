import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReaderContext, type Reader } from "../foundation/reader";
import type { FocusSession } from "../state";
import DoorHall from "./DoorHall";
import { DOORS, DOORS_KEY, DOORS_PATH, SessionsContext, wholeSessions, type DoorId } from "./doors";
import DoorsPage from "./DoorsPage";
import KeyEarned from "./KeyEarned";
import Keyhole from "./Keyhole";
import { ROOMS } from "./rooms/rooms";

const Where = () => <output>{useLocation().pathname}</output>;
const show = (path: string, { sessions = 0, reader = "student" as Reader } = {}) =>
  render(
    <ReaderContext value={reader}>
      <SessionsContext value={sessions}>
        <MemoryRouter initialEntries={[path]}>
          <Where />
          <Routes>
            <Route path={`${DOORS_PATH}/:id?`} element={<DoorsPage />} />
            <Route path="/earned" element={<KeyEarned />} />
            <Route
              path="*"
              element={
                <>
                  {DOORS.map(({ id }) => (
                    <section key={id} aria-label={id}>
                      <Keyhole id={id} />
                    </section>
                  ))}
                  <DoorHall />
                </>
              }
            />
          </Routes>
        </MemoryRouter>
      </SessionsContext>
    </ReaderContext>,
  );
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const find = (id: DoorId) => fireEvent.click(within(screen.getByRole("region", { name: id })).getByRole("button", { name: "Một lỗ khóa nhỏ" }));
const openAll = (but?: DoorId) => {
  const at = Object.fromEntries(DOORS.filter(({ id }) => id !== but).map(({ id }) => [id, "2026-12-28T00:00:00Z"]));
  localStorage.setItem(DOORS_KEY, JSON.stringify({ seen: at, open: at, marks: {} }));
};
const here = () => screen.getByRole("status").textContent;

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("a key for a whole session", () => {
  it("is not given for one that was cut short, left early or timed for less", () => {
    const at = Date.parse("2026-12-28T08:00:00Z");
    const one = (minutes: number, more: Partial<FocusSession> = {}): FocusSession => ({
      id: `${minutes}`,
      status: "completed",
      mode: "classic",
      minutes: 20,
      started_at: new Date(at).toISOString(),
      ends_at: new Date(at + 20 * 60_000).toISOString(),
      completed_at: new Date(at + minutes * 60_000).toISOString(),
      ...more,
    });
    expect(wholeSessions([one(20), one(20, { mode: "stopwatch" }), one(31, { mode: "stopwatch" })])).toBe(3);
    expect(wholeSessions([one(20, { status: "cancelled" }), one(4, { mode: "stopwatch" }), one(5, { minutes: 5 })])).toBe(0);
  });

  it("opens one door: the first is a present, the next has to be worked for", () => {
    show("/");
    find("cua-so");
    const card = screen.getByRole("dialog", { name: "Em tìm thấy một lỗ khóa" });
    expect(card.textContent).toContain("Chìa đầu tiên tặng em.");
    fireEvent.click(within(card).getByRole("button", { name: "Mở cửa" }));
    expect(here()).toBe("/cua-bi-mat/cua-so");
    expect(screen.getByRole("heading", { level: 1, name: "Cửa sổ nào vừa đổi" })).toBeTruthy();
    cleanup();
    show("/");
    find("thuyen");
    const second = screen.getByRole("dialog");
    expect(second.textContent).toContain("Em làm trọn một phiên 20 phút trên giấy là có chìa.");
    expect(within(second).queryByRole("button", { name: "Mở cửa" })).toBeNull();
    fireEvent.click(within(second).getByRole("button", { name: "Làm 20 phút" }));
    expect(here()).toBe("/tap-trung-vang");
    cleanup();
    show("/", { sessions: 1 });
    press("Mở cửa số 1");
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Mở cửa" }));
    expect(here()).toBe("/cua-bi-mat/thuyen");
  });

  it("comes with a word about where to look next, and stops once every door is open", () => {
    localStorage.setItem(DOORS_KEY, JSON.stringify({ seen: { thuyen: "x" }, open: { thuyen: "x" } }));
    show("/earned", { sessions: 1 });
    expect(screen.getByRole("region", { name: "Em vừa có một chiếc chìa" }).textContent).toContain(DOORS[1].clue);
    cleanup();
    openAll();
    show("/earned", { sessions: 9 });
    expect(screen.queryByRole("region")).toBeNull();
  });
});

describe("the address of a door", () => {
  it("does not open it for whoever was only told", () => {
    show("/cua-bi-mat/mau-chu", { sessions: 5 });
    expect(screen.getByRole("heading", { level: 1, name: "Cửa này còn khóa" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Bắt đầu" })).toBeNull();
    cleanup();
    openAll("nhin-lau");
    show("/cua-bi-mat/cua-cuoi", { sessions: 9 });
    expect(screen.getByRole("heading", { level: 1, name: "Cửa này còn khóa" })).toBeTruthy();
    cleanup();
    show("/cua-bi-mat/khong-co");
    expect(screen.getByRole("heading", { level: 1, name: "Không tìm thấy trang này" })).toBeTruthy();
  });

  it("opens every door to a teacher, with the places where students look for them", () => {
    show("/cua-bi-mat", { reader: "teacher" });
    const hall = screen.getByRole("region", { name: "Bảy cánh cửa giấu trong trang" });
    expect(within(hall).getAllByRole("link")).toHaveLength(8);
    for (const { where } of DOORS) expect(hall.textContent).toContain(where);
  });

  it("leads to the last room once all seven are open", () => {
    openAll();
    show("/cua-bi-mat");
    fireEvent.click(screen.getByRole("link", { name: /^Đổi vai/ }));
    expect(screen.getByRole("heading", { level: 1, name: "Giờ tới lượt em làm người thử" })).toBeTruthy();
  });
});

describe("behind the doors", () => {
  beforeEach(() => openAll());
  const why = () => screen.queryByRole("region", { name: "Chuyện gì vừa xảy ra?" });
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("has a reason, a question and a source for every test", () => {
    for (const { id } of DOORS) {
      expect(ROOMS[id].why.length).toBeGreaterThan(1);
      expect(ROOMS[id].ask.endsWith("?")).toBe(true);
      expect(ROOMS[id].source).not.toBe("");
    }
  });

  it("counts for 20 seconds, then asks about the boat, and keeps what came out", async () => {
    vi.useFakeTimers();
    show("/cua-bi-mat/thuyen");
    press("Bắt đầu, 20 giây");
    await wait(20_500);
    fireEvent.change(screen.getByLabelText(/chạm mép khung bao nhiêu lần/), { target: { value: "12" } });
    press("Xong");
    press("Không thấy gì");
    expect(screen.getByText(/một chiếc thuyền giấy vừa đi ngang/)).toBeTruthy();
    expect(why()?.textContent).toContain("Simons và Chabris (1999)");
    const mark = JSON.parse(localStorage.getItem(DOORS_KEY)!).marks.thuyen as string;
    // Hard enough to keep somebody busy, and still possible to count.
    const hits = Number(/đúng là (\d+)/.exec(mark)?.[1]);
    expect(hits).toBeGreaterThan(8);
    expect(hits).toBeLessThan(28);
    press("Xem lại, lần này đừng đếm");
    await wait(20_500);
    expect(screen.getByRole("button", { name: "Xem lại, lần này đừng đếm" })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(DOORS_KEY)!).marks.thuyen).toBe(mark);
  });

  it("times 15 seconds twice", async () => {
    vi.useFakeTimers();
    show("/cua-bi-mat/dong-ho");
    press("Bắt đầu");
    await wait(13_000);
    press("Dừng, đủ 15 giây");
    press("Lần hai");
    await wait(18_000);
    press("Dừng, đủ 15 giây");
    expect(screen.getByText("Có bảng tin, em dừng muộn hơn 5,0 giây.")).toBeTruthy();
    expect(why()).toBeTruthy();
  });

  it("takes ten presses by one rule and ten by two, and only the next one counts", () => {
    show("/cua-bi-mat/hai-viec");
    press("Bắt đầu");
    press("3");
    expect(screen.getByRole("button", { name: "3" }).hasAttribute("disabled")).toBe(false);
    for (let i = 1; i <= 10; i++) press(`${i}`);
    press("Vòng hai");
    for (const one of ["1", "A", "2", "B", "3", "C", "4", "D", "5", "E"]) press(one);
    expect(why()?.textContent).toContain("Rogers và Monsell (1995)");
  });

  it("asks for the ink, and never for the word when the two differ", () => {
    show("/cua-bi-mat/mau-chu");
    const inks: Record<string, string> = { "rgb(211, 38, 43)": "đỏ", "rgb(29, 95, 224)": "xanh", "rgb(211, 146, 0)": "vàng", "rgb(24, 24, 24)": "đen" };
    const word = () => document.querySelector<HTMLElement>(".rm-word")!;
    for (const [start, same] of [["Bắt đầu", true], ["Vòng hai", false]] as const) {
      press(start);
      for (let i = 0; i < 8; i++) {
        const ink = inks[word().style.color];
        expect(word().textContent!.toLowerCase() === ink).toBe(same);
        press(`Mực ${ink}`);
      }
    }
    expect(why()?.textContent).toContain("Stroop (1935)");
  });

  it("hides one changing window behind a blink, then shows it without", async () => {
    vi.useFakeTimers();
    show("/cua-bi-mat/cua-so");
    for (const [start, turn] of [["Bắt đầu", 760], ["Vòng hai", 760]] as const) {
      press(start);
      const windows = () => screen.getAllByRole("button", { name: /^Cửa sổ hàng/ });
      const lit = () => windows().map((one) => one.hasAttribute("data-lit"));
      const before = lit();
      await wait(turn);
      const odd = lit().flatMap((on, i) => (on === before[i] ? [] : [i]));
      expect(odd).toHaveLength(1);
      fireEvent.click(windows()[odd[0]]);
    }
    expect(why()).toBeTruthy();
  });

  it("lets whoever cannot find the window go on", async () => {
    vi.useFakeTimers();
    show("/cua-bi-mat/cua-so");
    press("Bắt đầu");
    await wait(41_000);
    press("Em chịu, qua vòng sau");
    expect(screen.getByRole("button", { name: "Vòng hai" })).toBeTruthy();
  });

  it("asks what was seen after a long look, and about the line across the blind spot", async () => {
    vi.useFakeTimers();
    show("/cua-bi-mat/nhin-lau");
    press("Bắt đầu");
    await wait(22_500);
    press("Có một chấm xanh chạy vòng");
    press("Xong");
    expect(why()).toBeTruthy();
    cleanup();
    show("/cua-bi-mat/diem-mu");
    press("Em chưa thấy gì");
    expect(screen.getByText(/chừng một gang tay/)).toBeTruthy();
    press("Mặt trăng biến mất rồi");
    press("Vẫn liền");
    expect(why()?.textContent).toContain("1668");
  });
});
