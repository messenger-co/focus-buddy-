import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { FocusPlan } from "../focus3/model";
import type { FocusSession } from "../state";
import { addUsage, emptyResearch, grantConsent, readResearch, writeResearch } from "../research/store";
import GoldenFocus, { measure } from "./GoldenFocus";
import { FLOW_KEY, newFlow, readFlow } from "./flow";

const MIN = 60_000;
let plans: FocusPlan[] = [];

function Harness({ now }: { now: number }) {
  const [rows, setRows] = useState<FocusSession[]>([]);
  const startFocus = async (plan: FocusPlan) => {
    plans.push(plan);
    const session: FocusSession = {
      id: "s-1",
      started_at: new Date(now).toISOString(),
      ends_at: new Date(now + plan.minutes * MIN).toISOString(),
      status: "active",
      mode: plan.mode,
      minutes: plan.minutes,
      goal: plan.goal,
      task_id: plan.taskId,
    };
    setRows([session]);
    return session;
  };
  const buddy = {
    loading: false,
    progress: { focus_sessions: rows },
    startFocus,
    changeFocus: vi.fn(async () => undefined),
    cancelFocus: async () => {
      setRows((old) =>
        old.map((s) =>
          s.status === "active" ? { ...s, status: "cancelled", cancelled_at: new Date(now + 7 * MIN).toISOString() } : s,
        ),
      );
      return { cancelled: true };
    },
    // A self-timed session ends when the student presses "Em đã xong", here 21 minutes in.
    completeFocus: async () => {
      setRows((old) =>
        old.map((s) =>
          s.status === "active" ? { ...s, status: "completed", completed_at: new Date(now + 21 * MIN).toISOString() } : s,
        ),
      );
      return { awarded_xp: 0 };
    },
  };
  return (
    <MemoryRouter>
      <GoldenFocus buddy={buddy as never} now={now} />
    </MemoryRouter>
  );
}

async function startSession() {
  fireEvent.click(screen.getByRole("button", { name: "Chọn nhiệm vụ này" }));
  // The task sheet carries the tally margin the student marks during the session.
  expect(screen.getByRole("heading", { name: "Lề đếm vạch" })).toBeTruthy();
  expect(screen.getByText("Muốn cầm điện thoại")).toBeTruthy();
  expect(screen.getByText("Nghĩ sang việc khác")).toBeTruthy();
  const begin = screen.getByRole("button", { name: /Bắt đầu 20 phút/ });
  expect((begin as HTMLButtonElement).disabled).toBe(true);
  for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
  expect((begin as HTMLButtonElement).disabled).toBe(false);
  await act(async () => {
    fireEvent.click(begin);
  });
}

beforeEach(() => {
  localStorage.clear();
  plans = [];
});
afterEach(cleanup);

describe("Golden 20-minute focus", () => {
  it("explains the suggestion and starts a 20-minute session after the Do Not Disturb checklist", async () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    expect(screen.getByRole("heading", { level: 1, name: "20 phút tập trung vàng" })).toBeTruthy();
    expect(screen.getByText("Gợi ý theo quy tắc")).toBeTruthy();
    expect(screen.getByText("Vì sao gợi ý nhiệm vụ này?")).toBeTruthy();
    // Without the online assistant, the rules still work and AI is clearly unavailable.
    expect((screen.getByRole("button", { name: /Cá nhân hóa bằng AI/ }) as HTMLButtonElement).disabled).toBe(true);

    await startSession();
    expect(plans).toEqual([
      expect.objectContaining({ mode: "classic", minutes: 20, taskId: expect.stringMatching(/^golden:/) }),
    ]);
    // No countdown anywhere on the session screen.
    expect(screen.queryByRole("timer")).toBeNull();
    expect(screen.getByText("đang chạy, không đếm ngược")).toBeTruthy();
    expect(screen.queryByText(/20:00|19:59/)).toBeNull();
    expect(document.documentElement.classList.contains("gf-zen-open")).toBe(true);
    expect(readFlow().stage).toBe("work");
  });

  it("records measured and self-reported results only for consenting students", async () => {
    writeResearch(grantConsent(emptyResearch()));
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    await startSession();
    fireEvent.click(screen.getByRole("button", { name: /Kết thúc sớm/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kết thúc và tự đánh giá" }));
    });
    expect(screen.getByRole("heading", { name: /Bước 4/ })).toBeTruthy();
    // The felt time is asked before the measured minutes are shown.
    expect(screen.queryByText(/7\/20/)).toBeNull();
    const reveal = screen.getByRole("button", { name: "Xem thời gian thật" }) as HTMLButtonElement;
    expect(reveal.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Số phút em cảm thấy"), { target: { value: "12" } });
    fireEvent.click(reveal);
    expect(screen.getByText(/7\/20 \(dừng sớm\)/)).toBeTruthy();
    expect(screen.getByText("12 phút")).toBeTruthy();
    expect(screen.queryByLabelText("Số phút em cảm thấy")).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Một phần" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm một lần" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm một lần" }));
    // Phone urges are part of the distractions: raising them past the total raises the total…
    const moreUrges = screen.getByRole("button", { name: "Thêm một lần muốn cầm điện thoại" });
    for (let i = 0; i < 3; i++) fireEvent.click(moreUrges);
    const [total, urges] = screen.getAllByRole("spinbutton") as HTMLInputElement[];
    expect([total.value, urges.value]).toEqual(["3", "3"]);
    // …and lowering the total lowers the urges with it.
    fireEvent.click(screen.getByRole("button", { name: "Bớt một lần" }));
    expect([total.value, urges.value]).toEqual(["2", "2"]);
    fireEvent.click(screen.getByRole("button", { name: "4/5" }));
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));

    expect(screen.getByText("Phản hồi theo quy tắc")).toBeTruthy();
    const [record] = readResearch().golden;
    expect(record).toMatchObject({
      focusedMinutes: 7,
      plannedMinutes: 20,
      endedEarly: true,
      completion: "partial",
      distractions: 2,
      phoneUrges: 2,
      feltMinutes: 12,
      focusRating: 4,
      selectedBy: "recommended",
      aiPersonalized: false,
      feedbackSource: "rules",
      supportWeek: 1,
      supportsOn: ["reminder", "clock", "suggestion"],
      version: "fb-golden-1.5",
    });
    expect(screen.getByText(/Đã lưu vào hồ sơ nghiên cứu/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Phiên mới/ }));
    expect(readFlow().history).toHaveLength(1);
    expect(screen.getByRole("heading", { name: /Bước 1/ })).toBeTruthy();
  });

  it("steps back by week 7: the student picks the task and times the session", async () => {
    writeResearch(grantConsent(emptyResearch()));
    localStorage.setItem(FLOW_KEY, JSON.stringify({ ...newFlow(), since: "2026-10-15" }));
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    expect(screen.getByText("Tuần thứ 7")).toBeTruthy();
    expect(screen.getByText("Em tự làm, app chỉ ghi lại")).toBeTruthy();
    // No suggestion and no AI coach until the student asks for them.
    expect(screen.getByText("Tuần này em tự chọn bài.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Chọn nhiệm vụ này" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Cá nhân hóa bằng AI/ })).toBeNull();
    fireEvent.click(document.querySelector<HTMLButtonElement>(".gf-option-btn")!);
    expect(screen.getByText("Em tự chọn")).toBeTruthy();
    expect(screen.queryByText("Vì sao gợi ý nhiệm vụ này?")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Chọn nhiệm vụ này" }));
    // Buddy no longer reminds, so the Do Not Disturb guide waits folded.
    expect(screen.getByText("Xem hướng dẫn bật Không làm phiền")).toBeTruthy();
    expect(screen.getByText(/Tuần này em tự canh giờ/)).toBeTruthy();
    for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Bắt đầu 20 phút/ }));
    });
    expect(plans).toEqual([expect.objectContaining({ mode: "stopwatch", minutes: 20 })]);
    expect(screen.getByText("em tự canh giờ")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Em đã xong/ }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Bỏ qua câu này" }));
    expect(screen.getByText("21/20")).toBeTruthy();
    expect(screen.getByText(/Phiên này em tự canh giờ: số phút/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));
    expect(readResearch().golden[0]).toMatchObject({
      plannedMinutes: 20,
      focusedMinutes: 21,
      endedEarly: false,
      selectedBy: "student",
      supportWeek: 7,
      supportsOn: [],
      version: "fb-golden-1.5",
    });
    // The schedule's start day stays for the next session.
    fireEvent.click(screen.getByRole("button", { name: /Phiên mới/ }));
    expect(readFlow().since).toBe("2026-10-15");
  });

  it("lets the student switch a support back on, and back to the schedule", () => {
    localStorage.setItem(FLOW_KEY, JSON.stringify({ ...newFlow(), since: "2026-10-15" }));
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    const suggestion = screen.getByRole("switch", { name: "App gợi ý bài" }) as HTMLInputElement;
    expect(suggestion.checked).toBe(false);
    fireEvent.click(suggestion);
    expect(readFlow().supportOverrides).toEqual({ suggestion: true });
    expect(screen.getByRole("button", { name: "Chọn nhiệm vụ này" })).toBeTruthy();
    expect(screen.getByText("Gợi ý theo quy tắc")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Về lại lịch của tuần này" }));
    expect(readFlow().supportOverrides).toEqual({});
    // Asking to see the suggestion once shows it for this session only.
    fireEvent.click(screen.getByRole("button", { name: "Xem gợi ý của app" }));
    expect(screen.getByRole("button", { name: "Chọn nhiệm vụ này" })).toBeTruthy();
    expect(readFlow().suggestionShown).toBe(true);
  });

  it("counts a self-timed session up to the cap and marks stops before 20 minutes as early", () => {
    const start = Date.parse("2026-12-02T08:00:00Z");
    const session = {
      id: "x",
      started_at: new Date(start).toISOString(),
      ends_at: new Date(start).toISOString(),
      status: "active",
      mode: "stopwatch",
      minutes: 0,
    } as FocusSession;
    expect(measure(session, start + 180 * MIN)).toEqual({
      plannedMinutes: 20,
      focusedMinutes: 40,
      pausedMinutes: 0,
      endedEarly: false,
    });
    expect(measure(session, start + 12 * MIN)).toMatchObject({ focusedMinutes: 12, endedEarly: true });
  });

  it("does not create research records without consent", async () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    await startSession();
    fireEvent.click(screen.getByRole("button", { name: /Kết thúc sớm/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kết thúc và tự đánh giá" }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Bỏ qua câu này" }));
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));
    expect(readResearch().golden).toHaveLength(0);
    expect(screen.getByText(/không được lưu vào hồ sơ nghiên cứu/)).toBeTruthy();
    expect(localStorage.getItem(FLOW_KEY)).toContain('"stage":"feedback"');
  });

  it("collapses rule scores by default, separates approved vs practice tasks, and opens the original poster", () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    const whyDetails = screen.getByText("Vì sao gợi ý nhiệm vụ này?").closest("details") as HTMLDetailsElement;
    expect(whyDetails.open).toBe(false);

    // Intuitive grade buttons and separated source tabs
    fireEvent.click(screen.getByRole("button", { name: "Lớp 7" }));
    expect(screen.getByRole("button", { name: "Lớp 7" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("tab", { name: /Bài của đề tài/ })).toBeTruthy();
    expect(screen.getByRole("tab", { name: /Bài luyện thêm/ })).toBeTruthy();

    // Original poster preserved uncropped in modal
    fireEvent.click(screen.getByRole("button", { name: /Xem áp phích gốc/ }));
    expect(screen.getByRole("dialog", { name: /Áp phích gốc/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Đóng áp phích" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    // Device-specific Do Not Disturb tabs in Step 2
    fireEvent.click(screen.getByRole("button", { name: "Chọn nhiệm vụ này" }));
    const iosTab = screen.getByRole("tab", { name: /iPhone \/ iPad/ });
    fireEvent.click(iosTab);
    expect(iosTab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText(/Trung tâm điều khiển/)).toBeTruthy();
  });

  it("connects approved 7-day journal entries to Step 1 context", () => {
    const withJournal = addUsage(grantConsent(emptyResearch()), {
      date: "2026-12-01",
      device: "phone",
      start: "19:00",
      end: "21:00",
      purpose: "entertainment",
      tasks: "",
      distractions: "",
      coping: "",
      completion: "done",
    });
    writeResearch(withJournal);
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    expect(screen.getByText(/Nhật ký 7 ngày: 1 lượt, 100% giải trí/)).toBeTruthy();
  });
});
