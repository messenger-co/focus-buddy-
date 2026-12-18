import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { FocusPlan } from "./model";
import FocusPage from "./FocusPage";

function makeBuddy() {
  return {
    loading: false,
    progress: {
      profile: {
        companion: "fox",
        color: "sage",
        accessory: "none",
        theme: "meadow",
        total_xp: 0,
      },
      focus_sessions: [],
    },
    changeFocus: vi.fn(async () => undefined),
    saveSessionNote: vi.fn(async () => undefined),
  };
}

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
});

describe("FocusPage mandatory mission gate", () => {
  it("blocks starting 20-minute focus until a curated mission is explicitly selected", async () => {
    const started: FocusPlan[] = [];
    const onStart = vi.fn(async (plan: FocusPlan) => {
      started.push(plan);
    });

    render(
      <MemoryRouter>
        <FocusPage
          title="20 phút tập trung vàng"
          requireMission
          buddy={makeBuddy() as never}
          now={Date.parse("2026-12-07T10:00:00Z")}
          busy={false}
          start={onStart}
          cancel={async () => undefined}
          finish={async () => undefined}
        />
      </MemoryRouter>,
    );

    const lockedBtn = screen.getByRole("button", { name: /Chọn nhiệm vụ để mở khóa/ });
    expect((lockedBtn as HTMLButtonElement).disabled).toBe(true);

    // Pressing Space while locked must NOT start the timer.
    fireEvent.keyDown(window, { code: "Space" });
    expect(onStart).not.toHaveBeenCalled();
    expect(screen.getByText(/Hãy chọn và khóa 1 nhiệm vụ/)).toBeTruthy();

    // Selecting a curated mission unlocks the timer and passes the mission goal & taskId.
    const missionButtons = screen.getAllByRole("button", { name: /Nhận nhiệm vụ này/ });
    expect(missionButtons.length).toBeGreaterThan(0);
    fireEvent.click(missionButtons[0]);

    const unlockedBtn = screen.getByRole("button", { name: /Bắt đầu phiên tập trung/ });
    expect((unlockedBtn as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText("Nhiệm vụ đã khóa cho phiên này")).toBeTruthy();

    await act(async () => {
      fireEvent.click(unlockedBtn);
    });
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(started[0].goal.length).toBeGreaterThan(0);
    expect(started[0].taskId).toMatch(/^mission:/);
  });

  it("allows locking a valid custom mission and rejects empty/short custom text", async () => {
    const started: FocusPlan[] = [];
    const onStart = vi.fn(async (plan: FocusPlan) => {
      started.push(plan);
    });

    render(
      <MemoryRouter>
        <FocusPage
          title="20 phút tập trung vàng"
          requireMission
          buddy={makeBuddy() as never}
          now={Date.parse("2026-12-07T10:00:00Z")}
          busy={false}
          start={onStart}
          cancel={async () => undefined}
          finish={async () => undefined}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("tab", { name: /Tự đặt nhiệm vụ/ }));
    const input = screen.getByLabelText("Nhiệm vụ 20 phút của em");
    const lockBtn = screen.getByRole("button", { name: /Khóa nhiệm vụ này/ }) as HTMLButtonElement;
    expect(lockBtn.disabled).toBe(true);

    fireEvent.change(input, { target: { value: "ab" } });
    expect(lockBtn.disabled).toBe(true);

    fireEvent.change(input, { target: { value: "Đọc kỹ bài Sang thu và ghi 3 ý chính ra vở" } });
    expect(lockBtn.disabled).toBe(false);
    fireEvent.click(lockBtn);

    const startBtn = screen.getByRole("button", { name: /Bắt đầu phiên tập trung/ }) as HTMLButtonElement;
    expect(startBtn.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(startBtn);
    });
    expect(started[0].goal).toBe("Đọc kỹ bài Sang thu và ghi 3 ý chính ra vở");
  });
});

describe("FocusPage lead section", () => {
  const NOW = Date.parse("2026-12-07T10:00:00Z");
  const renderPage = (sessions: unknown[]) => {
    const buddy = makeBuddy();
    buddy.progress.focus_sessions = sessions as never[];
    return render(
      <MemoryRouter>
        <FocusPage
          title="20 phút tập trung vàng"
          requireMission
          lead={<section aria-label="Phiên 5 bước của đề tài" />}
          buddy={buddy as never}
          now={NOW}
          busy={false}
          start={async () => undefined}
          cancel={async () => undefined}
          finish={async () => undefined}
        />
      </MemoryRouter>,
    );
  };

  it("shows the lead section before a session and hides it while one runs", () => {
    renderPage([]);
    expect(screen.getByRole("region", { name: "Phiên 5 bước của đề tài" })).toBeTruthy();
    cleanup();

    renderPage([
      {
        id: "s1",
        started_at: new Date(NOW - 5 * 60_000).toISOString(),
        ends_at: new Date(NOW + 15 * 60_000).toISOString(),
        completed_at: null,
        status: "active",
        mode: "classic",
        minutes: 20,
        task_id: "mission:doc-tom-tat",
      },
    ]);
    expect(screen.queryByRole("region", { name: "Phiên 5 bước của đề tài" })).toBeNull();
  });
});
