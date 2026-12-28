import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** What a class finds out within a day: each of these was a way round the 20 minutes. */
vi.mock("../cloudConfig", async (original) => ({ ...(await original<typeof import("../cloudConfig")>()), cloudConfigured: true }));
const screenLock = vi.hoisted(() => ({ held: true }));
vi.mock("../foundation/awake", async (original) => ({ ...(await original<typeof import("../foundation/awake")>()), isAwake: () => screenLock.held }));

import { allowBeta, BETA_KEY, betaAllowed, readBeta } from "../foundation/beta";
import { BetaGate, BetaSettings } from "../foundation/BetaControls";
import { ReaderContext, ShowingContext, type Reader } from "../foundation/reader";
import { TASK_BANK } from "../golden/taskBank";
import type { FocusSession } from "../state";
import SessionDone from "../work/SessionDone";
import AwayCard from "./AwayCard";
import { missingTime, noteStart } from "./trueTime";
import { useAway } from "./useAway";
import { useTaps } from "./useTaps";

const MINUTE = 60_000;
const session = (id = "s1"): FocusSession => ({
  id,
  status: "active",
  mode: "classic",
  minutes: 20,
  started_at: new Date(Date.now()).toISOString(),
  ends_at: new Date(Date.now() + 20 * MINUTE).toISOString(),
});
beforeEach(() => {
  localStorage.clear();
  screenLock.held = true;
});
afterEach(() => {
  cleanup();
  // The seven presses hold back what is pressed at the same spot right after them.
  fireEvent.click(document.body, { screenX: 900, screenY: 900 });
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the answer", () => {
  const over = (reader: Reader, counted: boolean, students = false) =>
    render(
      <ReaderContext value={reader}>
        <ShowingContext value={students}>
          <MemoryRouter>
            <SessionDone ended={{ title: "Bài", task: TASK_BANK.find((task) => task.challengeId), counted }} close={() => {}} />
          </MemoryRouter>
        </ShowingContext>
      </ReaderContext>,
    );
  it("stays shut for a student who stops early, and is there after the 20 minutes and for a teacher", () => {
    over("student", false);
    expect(screen.queryByRole("heading", { name: "Đáp án" })).toBeNull();
    expect(screen.getByText(/Đáp án mở khi em làm trọn 20 phút/)).toBeTruthy();
    // Not left with nothing: how to do it, and straight back to it.
    expect(screen.getByRole("heading", { name: "Cách làm bài này" })).toBeTruthy();
    cleanup();
    over("student", true);
    expect(screen.getByRole("heading", { name: "Đáp án" })).toBeTruthy();
    cleanup();
    over("teacher", false, true);
    expect(screen.getByRole("heading", { name: "Đáp án" })).toBeTruthy();
    cleanup();
    // Anybody can sign up as a teacher: without a student in a class the account opens nothing.
    over("teacher", false);
    expect(screen.queryByRole("heading", { name: "Đáp án" })).toBeNull();
  });

  it("opens after seven quick presses for everybody, and there is no key for that", () => {
    const end = vi.fn();
    const Clock = () => <button onClick={useTaps(end)}>20:00</button>;
    render(<ShowingContext value={false}><Clock /></ShowingContext>);
    for (let i = 0; i < 7; i++) fireEvent.click(screen.getByRole("button"), { screenX: 9, screenY: 9 });
    expect(end).toHaveBeenCalledTimes(1);
    cleanup();
    render(
      <MemoryRouter>
        <SessionDone ended={{ title: "Bài", task: TASK_BANK.find((task) => task.challengeId), counted: false, tapped: true }} close={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Đáp án" })).toBeTruthy();
    expect(screen.queryByText("Em vừa có một chiếc chìa")).toBeNull();
  });
});

describe("the games behind the beta switches", () => {
  it("are out of a student's reach, also with the switch left on by somebody else", () => {
    localStorage.setItem(BETA_KEY, JSON.stringify({ games: true }));
    const look = () => render(<MemoryRouter><BetaSettings /><BetaGate id="games" openSettings={() => {}}><p>Trò chơi</p></BetaGate></MemoryRouter>);
    expect(betaAllowed()).toBe(false);
    expect(readBeta().games).toBe(false);
    look();
    expect(screen.queryByText("Trò chơi")).toBeNull();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Không tìm thấy trang này" })).toBeTruthy();
    act(() => allowBeta(true));
    expect(screen.getByText("Trò chơi")).toBeTruthy();
    act(() => allowBeta(false));
    expect(screen.queryByText("Trò chơi")).toBeNull();
  });
});

describe("going somewhere else while the clock runs", () => {
  let away: ReturnType<typeof useAway>;
  const Page = ({ of }: { of: FocusSession }) => {
    away = useAway(of, true);
    return away.gone === null ? null : <AwayCard ms={away.gone} over={false} stayed={away.clear} went={() => {}} />;
  };
  const turn = (state: "hidden" | "visible") => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
  };
  const leave = (ms: number) => {
    turn("hidden");
    vi.advanceTimersByTime(ms);
  };
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(document, "hasFocus").mockReturnValue(true);
  });

  it("is asked about on the way back, and the end of the session waits for the answer", () => {
    render(<Page of={session()} />);
    leave(6 * MINUTE);
    expect(away.waits()).toBe(true);
    turn("visible");
    expect(screen.getByRole("dialog", { name: "Em vừa rời trang 6 phút" })).toBeTruthy();
    expect(away.waits()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Màn hình tắt, em vẫn làm bài" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(away.waits()).toBe(false);
  });

  it("is not asked about after a moment, nor on a phone that goes dark by itself", () => {
    render(<Page of={session()} />);
    leave(8_000);
    turn("visible");
    expect(screen.queryByRole("dialog")).toBeNull();
    screenLock.held = false;
    leave(6 * MINUTE);
    expect(away.waits()).toBe(false);
    turn("visible");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("is also noticed when the page was closed in between", () => {
    const one = session();
    render(<Page of={one} />);
    turn("hidden");
    const kept = localStorage.getItem("focus-buddy-left-v1")!;
    cleanup();
    localStorage.setItem("focus-buddy-left-v1", kept);
    vi.advanceTimersByTime(21 * MINUTE);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    render(<Page of={one} />);
    expect(screen.getByRole("dialog", { name: "Em vừa rời trang 21 phút" })).toBeTruthy();
  });
});

describe("a clock that was put forward", () => {
  /** The server's time goes on by itself, whatever the device says. */
  let server = Date.parse("2026-12-28T08:00:00Z");
  const answers = (on = true) =>
    vi.stubGlobal("fetch", vi.fn(async () => {
      if (!on) throw new TypeError("offline");
      return new Response(null, { headers: { date: new Date(server).toUTCString() } });
    }));
  beforeEach(() => void vi.useFakeTimers());
  const start = async (id: string) => {
    const one = session(id);
    noteStart(id);
    await vi.advanceTimersByTimeAsync(0);
    return one;
  };

  it("does not shorten the 20 minutes", async () => {
    answers();
    const one = await start("moved");
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    server += 2 * MINUTE;
    expect(Math.round((await missingTime(one)) / MINUTE)).toBe(18);
  });

  it("is told apart from a phone that slept, and holds nobody up without a network", async () => {
    answers();
    const slept = await start("slept");
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    server += 20 * MINUTE;
    expect(await missingTime(slept)).toBe(0);
    answers(false);
    const offline = await start("offline");
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    expect(await missingTime(offline)).toBe(0);
  });

  it("is not even asked about when the browser has counted the whole time itself", async () => {
    answers();
    const one = await start("honest");
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    vi.mocked(fetch).mockClear();
    expect(await missingTime(one)).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });
});
