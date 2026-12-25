import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { FocusPlan } from "./model";
import FocusPage from "./FocusPage";
import { readFullView } from "./fullView";
import { OPEN_LINE_KEY, readOpenLine } from "../golden/openLine";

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
    fireEvent.click(screen.getByRole("tab", { name: "Đọc hiểu" }));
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

describe("a hundred missions in the picker", () => {
  const open = (state?: { mission: string }, sessions: unknown[] = []) => {
    const buddy = makeBuddy();
    buddy.progress.focus_sessions = sessions as never[];
    render(
      <MemoryRouter initialEntries={[{ pathname: "/tap-trung-vang", state }]}>
        <FocusPage requireMission buddy={buddy as never} now={Date.parse("2026-12-07T10:00:00Z")} busy={false} start={async () => undefined} cancel={async () => undefined} finish={async () => undefined} />
      </MemoryRouter>,
    );
  };
  const cards = () => document.querySelectorAll(".ms-card");

  it("opens on six, lays out more on request, and sorts study tasks by subject", () => {
    open();
    expect(cards()).toHaveLength(6);
    expect(screen.getByText("100 việc để chọn, mỗi ngày gợi ý 6 việc khác.")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Quan sát" }));
    expect(cards()).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: "Xem thêm 8 việc" }));
    expect(cards()).toHaveLength(16);
    expect(screen.queryByRole("group", { name: "Môn học" })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Học tập" }));
    fireEvent.click(screen.getByRole("button", { name: "Toán" }));
    expect(cards()).toHaveLength(4);
    expect(screen.getByText("4 việc môn Toán, việc nhẹ xếp trước.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Xem thêm/ })).toBeNull();
  });

  it("has the mission the home page sent already picked, and says which ones were done", () => {
    const at = (time: string) => `2026-12-06T${time}:00.000Z`;
    open({ mission: "doc-tho-cham" }, [
      { id: "a", status: "completed", mode: "classic", minutes: 20, task_id: "golden:doc-tho-cham", started_at: at("09:00"), ends_at: at("09:20"), completed_at: at("09:20"), break_dismissed: true },
    ]);
    const on = document.querySelectorAll('.ms-card[aria-pressed="true"]');
    expect(on).toHaveLength(1);
    expect(on[0].textContent).toContain("Đọc chậm một bài thơ");
    expect(on[0].textContent).toContain("đã làm");
    expect(cards()).toHaveLength(6);
    expect(screen.getByRole("button", { name: "Bắt đầu 20 phút" })).toBeTruthy();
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

describe("FocusPage after a session", () => {
  it("lights the lantern of today and leads to the progress page", () => {
    const buddy = makeBuddy();
    const at = (time: string) => `2026-12-07T${time}:00.000Z`;
    const kept = { status: "completed", mode: "classic", minutes: 20, break_minutes: 5 };
    Object.assign(buddy.progress, {
      focus_sessions: [
        { ...kept, id: "b", started_at: at("09:39"), ends_at: at("09:59"), completed_at: at("09:59"), break_ends_at: at("10:04") },
        { ...kept, id: "a", started_at: "2026-12-05T09:00:00.000Z", ends_at: "2026-12-05T09:20:00.000Z", completed_at: "2026-12-05T09:20:00.000Z", break_dismissed: true },
      ],
    });
    render(
      <MemoryRouter>
        <FocusPage
          title="20 phút tập trung vàng"
          requireMission
          buddy={buddy as never}
          now={Date.parse("2026-12-07T10:00:00Z")}
          busy={false}
          start={async () => undefined}
          cancel={async () => undefined}
          finish={async () => undefined}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText("Xong rồi. Nghỉ một chút nhé.")).toBeTruthy();
    const days = screen.getByRole("list", { name: "Bảy ngày qua" });
    expect(days.children).toHaveLength(7);
    expect(days.lastElementChild!.textContent).toContain("Hôm nay: 20 phút");
    expect(days.querySelectorAll("[data-lit]")).toHaveLength(2);
    expect(screen.getByText("20 phút hôm nay, 2 trên 7 ngày có đèn")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Xem ở Tiến trình" }).getAttribute("href")).toBe("/hanh-trinh");
  });
});

describe("FocusPage and the sentence left open", () => {
  const NOW = Date.parse("2026-12-07T10:00:00Z");
  const ago = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
  const LEFT = { words: "Em nghĩ ông Hai đau vì", title: "Tóm tắt trong 5 câu", task: "doc-tom-tat", session: "s0", at: ago(24 * 60) };
  const open = (sessions: unknown[], start = vi.fn(async (_plan: FocusPlan) => undefined)) => {
    const buddy = makeBuddy();
    buddy.progress.focus_sessions = sessions as never[];
    render(
      <MemoryRouter>
        <FocusPage
          title="20 phút tập trung vàng"
          requireMission
          buddy={buddy as never}
          now={NOW}
          busy={false}
          start={start}
          cancel={async () => undefined}
          finish={async () => undefined}
        />
      </MemoryRouter>,
    );
    return start;
  };
  const REST = {
    id: "s1",
    started_at: ago(21),
    ends_at: ago(1),
    completed_at: ago(1),
    break_ends_at: new Date(NOW + 4 * 60_000).toISOString(),
    status: "completed",
    mode: "classic",
    minutes: 20,
    break_minutes: 5,
    goal: "Tóm tắt trong 5 câu",
    task_id: "mission:doc-tom-tat",
  };

  it("opens with yesterday's sentence and goes on with the same work in one press", async () => {
    localStorage.setItem(OPEN_LINE_KEY, JSON.stringify(LEFT));
    const start = open([]);
    expect(screen.getByRole("heading", { name: "Hôm qua em dừng bút ở đây" })).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Viết tiếp 20 phút" }));
    });
    expect(start).toHaveBeenCalledWith(expect.objectContaining({ minutes: 20, taskId: "mission:doc-tom-tat" }));
  });

  it("shows the sentence while the session that goes on from it runs", () => {
    localStorage.setItem(OPEN_LINE_KEY, JSON.stringify(LEFT));
    const running = { ...REST, id: "s2", started_at: ago(2), ends_at: new Date(NOW + 18 * 60_000).toISOString(), completed_at: null, break_ends_at: undefined, status: "active" };
    open([running]);
    expect(screen.queryByRole("heading", { name: "Hôm qua em dừng bút ở đây" })).toBeNull();
    expect(screen.getByText("Viết tiếp từ câu này")).toBeTruthy();
    expect(readOpenLine()?.resumed).toBe("s2");
  });

  it("asks for the open sentence in the break, keeps it, and stops asking once all is written", () => {
    open([REST]);
    expect(screen.getByRole("heading", { name: "Câu đang viết dở, cứ để dở" })).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Mấy chữ đầu của câu em đang viết dở" }), { target: { value: "Vì tam giác ABC" } });
    fireEvent.click(screen.getByRole("button", { name: "Để dành câu này" }));
    expect(screen.getByRole("heading", { name: "Để dành rồi" })).toBeTruthy();
    expect(readOpenLine()).toMatchObject({ words: "Vì tam giác ABC", title: "Tóm tắt trong 5 câu", task: "doc-tom-tat", session: "s1" });
    cleanup();

    localStorage.clear();
    open([REST]);
    fireEvent.click(screen.getByRole("button", { name: "Em viết xong rồi" }));
    expect(screen.queryByRole("heading", { name: "Câu đang viết dở, cứ để dở" })).toBeNull();
    expect(readOpenLine()).toBeNull();
  });
});

describe("the countdown that counts only in full screen", () => {
  const plan = { mode: "classic", minutes: 20, breakMinutes: 5, goal: "Đọc", taskId: "", full: true } as FocusPlan;

  it("asks before the site's own button gives up full screen, and says what that costs", async () => {
    const cancel = vi.fn(async () => undefined);
    const buddy = makeBuddy();
    const at = Date.parse("2026-12-07T10:00:00Z");
    (buddy.progress as { focus_sessions: unknown[] }).focus_sessions = [
      { id: "s1", status: "active", mode: "classic", minutes: 20, full: plan.full, started_at: new Date(at).toISOString(), ends_at: new Date(at + 20 * 60_000).toISOString() },
    ];
    render(
      <MemoryRouter>
        <FocusPage requireMission autoFullscreen buddy={buddy as never} now={at + 60_000} busy={false} start={async () => undefined} cancel={cancel} finish={async () => undefined} />
      </MemoryRouter>,
    );
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Toàn màn hình" })));
    expect(readFullView()).toBe(true);
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Thu nhỏ" })));
    expect(screen.getByRole("alertdialog").textContent).toContain("không được tính");
    expect(readFullView()).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Kết thúc phiên" }));
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe("what comes after a session", () => {
  const at = Date.parse("2026-12-07T10:00:00Z");
  const minute = (n: number) => new Date(at + n * 60_000).toISOString();
  const running = (task_id: string, goal: string) => ({ id: "s1", status: "active", mode: "classic", minutes: 20, goal, task_id, started_at: minute(0), ends_at: minute(20) });
  const over = (task_id: string, goal: string) => ({ ...running(task_id, goal), status: "completed", completed_at: minute(20), break_minutes: 5, break_ends_at: minute(25) });
  const open = (session: unknown, now = at + 60_000) => {
    const cancel = vi.fn(async () => undefined);
    const buddy = makeBuddy();
    buddy.progress.focus_sessions = [session] as never[];
    // Buddy sits beside a running clock, so it needs a colour that exists.
    buddy.progress.profile.color = "mint";
    render(
      <MemoryRouter>
        <FocusPage requireMission buddy={buddy as never} now={now} busy={false} start={async () => undefined} cancel={cancel} finish={async () => undefined} />
      </MemoryRouter>,
    );
    return cancel;
  };
  beforeEach(() => {
    sessionStorage.clear();
    // The window still ignores the spot that the test before has pressed. A press somewhere else ends that.
    fireEvent.click(document.body, { screenX: 5000, screenY: 5000 });
  });

  it("opens the answer by itself when time is up, with the way into the gallery", async () => {
    open(over("mission:thu-thach-hanh-tinh-xanh", "Giải cứu hành tinh xanh"), at + 20 * 60_000 + 2000);
    const dialog = await screen.findByRole("dialog", { name: "Giải cứu hành tinh xanh" });
    expect(dialog.textContent).toContain("Hết 20 phút rồi");
    expect(dialog.textContent).toContain("30 × 5 × 50% = 75 chai nhựa.");
    expect(within(dialog).getByRole("button", { name: /^Thêm vào bộ sưu tập/ })).toBeTruthy();
  });

  it("does so once, also after a reload, and again when asked", async () => {
    const session = over("mission:thu-thach-hanh-tinh-xanh", "Giải cứu hành tinh xanh");
    const now = at + 21 * 60_000;
    open(session, now);
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    cleanup();
    open(session, now);
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeNull();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Xem lại đáp án" })));
    expect(screen.getByRole("dialog").textContent).toContain("75 chai nhựa");
  });

  it("still does so for a phone picked up a while later, but not for a session of long ago", async () => {
    const session = over("mission:thu-thach-hanh-tinh-xanh", "Giải cứu hành tinh xanh");
    open(session, at + 60 * 60_000);
    expect(await screen.findByRole("dialog")).toBeTruthy();
    cleanup();
    sessionStorage.clear();
    open(session, at + 24 * 60 * 60_000);
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("ends the session after seven quick presses on the clock, not counted, and shows the answer as well", async () => {
    const cancel = open(running("mission:thu-thach-hanh-tinh-xanh", "Giải cứu hành tinh xanh"));
    const dial = document.querySelector(".fc-dial")!;
    const spot = { screenX: 400, screenY: 300 };
    for (let i = 0; i < 6; i++) fireEvent.click(dial, spot);
    expect(cancel).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(dial, spot));
    expect(cancel).toHaveBeenCalledTimes(1);
    const dialog = screen.getByRole("dialog", { name: "Giải cứu hành tinh xanh" });
    expect(dialog.textContent).toContain("không được tính");
    expect(dialog.textContent).toContain("75 chai nhựa");
  });

  it("keeps the answer open however often the clock is pressed, until somebody presses beside it on purpose", async () => {
    open(running("mission:thu-thach-hanh-tinh-xanh", "Giải cứu hành tinh xanh"));
    const dial = document.querySelector(".fc-dial")!;
    const spot = { screenX: 400, screenY: 300 };
    for (let i = 0; i < 6; i++) fireEvent.click(dial, spot);
    await act(async () => void fireEvent.click(dial, spot));
    const veil = document.querySelector(".sheet-veil")!;
    // The presses go on where the clock was. The sheet has come up over it, and a press beside a sheet closes it.
    for (let i = 0; i < 8; i++) {
      fireEvent.mouseDown(veil, { screenX: 400 + i, screenY: 300 - i });
      fireEvent.click(veil, { screenX: 400 + i, screenY: 300 - i });
    }
    expect(screen.getByRole("dialog").textContent).toContain("75 chai nhựa");
    // Somewhere else it is meant, and works at once.
    fireEvent.mouseDown(veil, { screenX: 40, screenY: 700 });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("listens to that spot again after a pause", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      open(running("mission:thu-thach-hanh-tinh-xanh", "Giải cứu hành tinh xanh"));
      const spot = { screenX: 400, screenY: 300 };
      for (let i = 0; i < 7; i++) await act(async () => void fireEvent.click(document.querySelector(".fc-dial")!, spot));
      const veil = document.querySelector(".sheet-veil")!;
      fireEvent.mouseDown(veil, spot);
      expect(screen.getByRole("dialog")).toBeTruthy();
      act(() => void vi.advanceTimersByTime(700));
      fireEvent.mouseDown(veil, spot);
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows a worked example for work out of the student's own book, and says who wrote it", async () => {
    open(over("mission:doc-tho-cham", "Đọc chậm một bài thơ"), at + 21 * 60_000);
    const dialog = await screen.findByRole("dialog", { name: "Đọc chậm một bài thơ" });
    expect(await within(dialog).findByText("Ví dụ với bài Qua Đèo Ngang của Bà Huyện Thanh Quan")).toBeTruthy();
    expect(dialog.textContent).toContain("Em tự soi: 5 câu của em có nhắc lại từ ngữ nào trong bài thơ không?");
    expect(dialog.textContent).toContain("do AI soạn, nhóm nghiên cứu chưa duyệt");
  });

  it("has no answer for a mission of the student's own, but takes the page into the gallery", async () => {
    open(over("", "Dọn tủ sách"), at + 21 * 60_000);
    const dialog = await screen.findByRole("dialog", { name: "Dọn tủ sách" });
    expect(dialog.textContent).toContain("Việc em tự đặt không có đáp án sẵn");
    expect(within(dialog).getByRole("button", { name: /^Thêm vào bộ sưu tập/ })).toBeTruthy();
  });
});
