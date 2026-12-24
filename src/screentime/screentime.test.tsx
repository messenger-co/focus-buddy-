import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyResearch, grantConsent, readResearch, startJournal, writeResearch } from "../research/store";
import { vietnamDay } from "../state";
import { lengthsIn, together, totalsIn, type Reading } from "./durations";

const shot = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("./readShot", () => ({ readShot: shot.read }));

const minutes = (line: string) => lengthsIn(line).map((one) => one.minutes);
const page = (...lines: [string, number][]) => lines.map(([text, height]) => ({ text, height }));

describe("a length of time on a phone's screen", () => {
  it("is read as iPhones and Android phones write it, in Vietnamese and in English", () => {
    for (const [line, want] of [
      ["4 giờ 23 phút", 263],
      ["4 giờ, 23 phút", 263],
      ["4h 23m", 263],
      ["2 hr, 14 min", 134],
      ["1 hour, 2 minutes", 62],
      ["48 phút", 48],
      ["3 giờ", 180],
    ] as const)
      expect(minutes(line), line).toEqual([want]);
    expect(minutes("1giờ52phút 1giờ 8 phút")).toEqual([112, 68]);
  });

  it("is still read when the letters were taken for others", () => {
    expect(minutes("4 giờỡ 23 phút")).toEqual([263]);
    expect(minutes("l2 phút")).toEqual([12]);
    expect(minutes("1O phút")).toEqual([10]);
  });

  it("is not a clock, a date, a battery or more than a day", () => {
    for (const line of ["21:47 5G 82%", "Hôm nay, 24 tháng 12", "00 giờ 06 giờ", "28 giờ 14 phút", "iPhone 15"]) expect(minutes(line), line).toEqual([]);
  });
});

describe("the total on a picture", () => {
  it("is the large number, not the longest app or the marks under the chart", () => {
    const seen = page(["21:47 5G 82%", 40], ["Hôm nay, 24 tháng 12", 41], ["48 phút", 85], ["12 giờ", 33], ["18 giờ", 33], ["TikTok 21 phút", 40]);
    expect(totalsIn(seen, 1100)).toEqual({ totals: [48, 21], average: false });
  });

  it("is not the average of a week, and the student hears about it", () => {
    const seen = page(["Trung bình hàng ngày", 38], ["4 giờ 2 phút", 85], ["TikTok 1 giờ 52 phút", 40]);
    expect(totalsIn(seen, 1100).average).toBe(true);
    expect(totalsIn(seen, 1100).totals[0]).not.toBe(242);
  });

  it("is not a bar of the chart that looks like a letter", () => {
    expect(totalsIn(page(["4 giờ 23 phút", 85], ["1h.", 240]), 1100).totals).toEqual([263]);
  });

  it("stands first with the other reading beside it when two looks do not agree", () => {
    expect(together({ totals: [586, 112], average: false }, { totals: [346, 112], average: false }).totals).toEqual([586, 346, 112]);
  });
});

/** The browser's part: Idle Detection as Chrome and Edge have it. */
class FakeDetector extends EventTarget {
  static answer: "granted" | "denied" = "granted";
  static last: FakeDetector | null = null;
  static requestPermission = vi.fn(async () => FakeDetector.answer);
  userState: "active" | "idle" = "active";
  screenState: "locked" | "unlocked" = "unlocked";
  start = vi.fn(async () => {
    FakeDetector.last = this;
  });
  become(user: "active" | "idle", screen: "locked" | "unlocked") {
    this.userState = user;
    this.screenState = screen;
    this.dispatchEvent(new Event("change"));
  }
}
const today = vietnamDay();
const load = async () => {
  vi.resetModules();
  return { pc: await import("./pcTime"), Ask: (await import("./PcAsk")).default, Machine: (await import("./MachineMinutes")).default };
};

beforeEach(() => {
  localStorage.clear();
  FakeDetector.answer = "granted";
  FakeDetector.requestPermission.mockClear();
  shot.read.mockReset();
  vi.stubGlobal("IdleDetector", FakeDetector);
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request: async (_: string, _o: unknown, work: () => Promise<void>) => work() } });
  URL.createObjectURL = vi.fn(() => "blob:shot");
  URL.revokeObjectURL = vi.fn();
  writeResearch(startJournal(grantConsent(emptyResearch(), Date.now(), { guardianForm: true }), today));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the count of this computer", () => {
  it("adds up only the time in which somebody is there and the screen is open", async () => {
    const { pc } = await load();
    let at = Date.parse("2026-12-24T03:00:00Z");
    const added: number[] = [];
    const counter = pc.createPcCounter(() => at, (_, ms) => added.push(ms));
    const after = (ms: number) => void (at += ms);
    counter.hear({ user: "active", screen: "unlocked" });
    after(60_000);
    counter.hear({ user: "idle", screen: "unlocked" });
    after(600_000);
    counter.hear({ user: "active", screen: "locked" });
    after(600_000);
    counter.hear({ user: "active", screen: "unlocked" });
    after(30_000);
    counter.settle();
    // The computer slept with the lid closed.
    after(8 * 3_600_000);
    counter.settle();
    expect(added).toEqual([60_000, 30_000, 180_000]);
  });

  it("starts only after the browser has asked and the student has agreed", async () => {
    const { pc, Ask } = await load();
    render(<Ask />);
    expect(screen.getByRole("heading").textContent).toBe("Đếm thời gian dùng máy tính này?");
    FakeDetector.answer = "denied";
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Cho phép" })));
    expect(screen.getByText(/Trình duyệt đang chặn/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(pc.PC_TIME_KEY) ?? "{}").choice).toBeUndefined();
    FakeDetector.answer = "granted";
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Thử lại" })));
    expect(screen.getByRole("heading").textContent).toContain("Hôm nay máy tính này đã dùng 0 phút");
    expect(FakeDetector.requestPermission).toHaveBeenCalledTimes(2);
  });

  it("keeps what it counted, and stops when it is told to", async () => {
    vi.useFakeTimers({ now: Date.now() });
    const { pc } = await load();
    const stop = new AbortController();
    const running = pc.countPcTime(stop.signal);
    await vi.advanceTimersByTimeAsync(90_000);
    FakeDetector.last!.become("idle", "unlocked");
    await vi.advanceTimersByTimeAsync(600_000);
    stop.abort();
    await running;
    const days = Object.values(JSON.parse(localStorage.getItem(pc.PC_TIME_KEY)!).days as Record<string, number>);
    expect(days.reduce((sum, ms) => sum + ms, 0)).toBe(90_000);
  });

  it("is not offered on a phone, or where the browser cannot ask", async () => {
    const { Ask } = await load();
    vi.stubGlobal("IdleDetector", undefined);
    render(<Ask />);
    expect(screen.queryByRole("heading")).toBeNull();
    cleanup();
    vi.stubGlobal("IdleDetector", FakeDetector);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (Linux; Android 15) Chrome/158 Mobile Safari/537.36");
    render(<Ask />);
    expect(screen.queryByRole("heading")).toBeNull();
    vi.restoreAllMocks();
  });
});

describe("the minutes of a day in the journal", () => {
  const choose = async (reading: Reading) => {
    shot.read.mockResolvedValue(reading);
    const input = document.querySelector<HTMLInputElement>("input[type=file]")!;
    await act(async () => void fireEvent.change(input, { target: { files: [new File(["x"], "a.png", { type: "image/png" })] } }));
  };
  const saved = () => readResearch().screenTime[today];

  it("come from a picture only after the student has checked them", async () => {
    const { Machine } = await load();
    render(<Machine day={today} saved={null} written={0} />);
    await choose({ totals: [586, 346], average: false });
    expect(await screen.findByText("9 giờ 46 phút")).toBeTruthy();
    expect(saved()).toBeUndefined();
    fireEvent.click(screen.getByRole("button", { name: "5 giờ 46 phút" }));
    fireEvent.click(screen.getByRole("button", { name: "Đúng rồi, dùng số này" }));
    await waitFor(() => expect(saved()).toBe(346));
  });

  it("add the phone and the computer, and a number typed by hand replaces both", async () => {
    const { pc, Machine } = await load();
    localStorage.setItem(pc.PC_TIME_KEY, JSON.stringify({ choice: "on", days: { [today]: 95 * 60_000 } }));
    window.dispatchEvent(new StorageEvent("storage", { key: pc.PC_TIME_KEY }));
    const { Machine: Fresh } = { Machine };
    render(<Fresh day={today} saved={null} written={0} />);
    act(() => void window.dispatchEvent(new StorageEvent("storage", { key: pc.PC_TIME_KEY })));
    fireEvent.click(within(screen.getByRole("region", { name: "Máy tính này" })).getByRole("button", { name: "Dùng số này" }));
    expect(saved()).toBe(95);
    await choose({ totals: [60], average: false });
    fireEvent.click(await screen.findByRole("button", { name: "Đúng rồi, dùng số này" }));
    expect(saved()).toBe(155);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "120" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
    expect(saved()).toBe(120);
  });

  it("are not taken from the page of a whole week, or from a picture without a number", async () => {
    const { Machine } = await load();
    render(<Machine day={today} saved={null} written={0} />);
    await choose({ totals: [112], average: true });
    expect(await screen.findByText(/trung bình của cả tuần/)).toBeTruthy();
    await choose({ totals: [], average: false });
    expect(await screen.findByText(/Chưa thấy số giờ nào/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Đúng rồi, dùng số này" })).toBeNull();
  });
});
