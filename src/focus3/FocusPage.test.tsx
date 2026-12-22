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

    // Without a task the big button never starts the timer; it points at the cards and says why.
    expect(screen.queryByRole("button", { name: "Bắt đầu 20 phút" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Chọn một việc để bắt đầu" }));
    expect(onStart).not.toHaveBeenCalled();
    expect(screen.getByText("Chọn một việc trước, rồi bấm bắt đầu.")).toBeTruthy();

    // Pressing Space without a task must NOT start the timer either.
    fireEvent.keyDown(window, { code: "Space" });
    expect(onStart).not.toHaveBeenCalled();

    // Picking a card readies the timer and passes the task's title and id.
    const card = screen.getByRole("button", { name: /Ba ý chính và một câu hỏi/ });
    expect(card.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(card);
    expect(card.getAttribute("aria-pressed")).toBe("true");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 20 phút" }));
    });
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(started[0].goal).toBe("Ba ý chính và một câu hỏi");
    expect(started[0].taskId).toMatch(/^mission:/);
  });

  it("picks a task for the student who cannot decide", () => {
    const onStart = vi.fn(async () => undefined);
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
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole("button", { name: "Chọn giúp em" }));
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    vi.useRealTimers();
    expect(document.querySelectorAll('.ms-card[aria-pressed="true"]')).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Bắt đầu 20 phút" })).toBeTruthy();
    // It only picks: the student is the one who starts.
    expect(onStart).not.toHaveBeenCalled();
  });

  it("accepts a task the student writes, but not an empty or very short one", async () => {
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

    fireEvent.click(screen.getByRole("tab", { name: "Tự đặt" }));
    const input = screen.getByLabelText("Việc em sẽ làm trong 20 phút");
    const lockBtn = screen.getByRole("button", { name: "Chọn việc này" }) as HTMLButtonElement;
    expect(lockBtn.disabled).toBe(true);

    fireEvent.change(input, { target: { value: "ab" } });
    expect(lockBtn.disabled).toBe(true);

    fireEvent.change(input, { target: { value: "Đọc kỹ bài Sang thu và ghi 3 ý chính ra vở" } });
    expect(lockBtn.disabled).toBe(false);
    fireEvent.click(lockBtn);

    const startBtn = screen.getByRole("button", { name: "Bắt đầu 20 phút" }) as HTMLButtonElement;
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
