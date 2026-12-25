import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { FocusPlan } from "../focus3/model";
import type { FocusSession } from "../state";
import { addUsage, emptyResearch, grantConsent, readResearch, writeResearch } from "../research/store";
import GoldenFocus from "./GoldenFocus";
import { FLOW_KEY, newFlow, readFlow } from "./flow";
import { measure } from "./measure";
import { OPEN_LINE_KEY, readOpenLine } from "./openLine";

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
  fireEvent.click(screen.getByRole("button", { name: "Chọn bài này" }));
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
    expect(screen.getByText("App gợi ý")).toBeTruthy();
    expect(screen.getByText("Vì sao là bài này?")).toBeTruthy();
    expect(screen.getByText(/theo quy tắc có sẵn, không dùng AI/)).toBeTruthy();
    // Without the online assistant, the rules still work and AI is clearly unavailable.
    expect((screen.getByRole("button", { name: "Nhờ AI chọn bài" }) as HTMLButtonElement).disabled).toBe(true);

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

  it("ends after seven quick presses on the ring, and gives the answers only once the student has judged their own work", async () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    await startSession();
    const ring = document.querySelector(".gf-zen .sr")!;
    // Where on the screen: presses that follow at this spot are ignored for a moment, those elsewhere are not.
    const spot = { screenX: 600, screenY: 400 };
    for (let i = 0; i < 6; i++) fireEvent.click(ring, spot);
    expect(screen.queryByRole("heading", { name: /Bước 4/ })).toBeNull();
    await act(async () => void fireEvent.click(ring, spot));
    expect(screen.getByRole("heading", { name: /Bước 4/ })).toBeTruthy();
    // The eighth press falls on whatever step 4 has there.
    const reached = vi.fn();
    document.addEventListener("click", reached);
    fireEvent.click(screen.getByRole("heading", { name: /Bước 4/ }), spot);
    document.removeEventListener("click", reached);
    expect(reached).not.toHaveBeenCalled();
    expect(screen.getByText(/Em tự chấm trước, đáp án hiện ở bước sau/)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /^Đáp án/ })).toBeNull();
    fireEvent.change(screen.getByLabelText("Số phút em cảm thấy"), { target: { value: "12" } });
    fireEvent.click(screen.getByRole("button", { name: "Xem thời gian thật" }));
    fireEvent.click(screen.getByRole("radio", { name: "Một phần" }));
    fireEvent.click(screen.getByRole("button", { name: "4/5" }));
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));
    expect(screen.getByRole("heading", { name: /^Đáp án/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Thêm vào bộ sưu tập/ })).toBeTruthy();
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
    expect(screen.queryByText("7 phút")).toBeNull();
    const reveal = screen.getByRole("button", { name: "Xem thời gian thật" }) as HTMLButtonElement;
    expect(reveal.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Số phút em cảm thấy"), { target: { value: "12" } });
    fireEvent.click(reveal);
    expect(screen.getByText("7 phút")).toBeTruthy();
    expect(screen.getByText("12 phút")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Em thấy phiên dài hơn thật 5 phút" })).toBeTruthy();
    expect(screen.getByText(/Dự định 20 phút, phiên dừng sớm/)).toBeTruthy();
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

    expect(screen.getByText("Phản hồi này viết theo quy tắc có sẵn, không dùng AI.")).toBeTruthy();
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
      version: "fb-golden-1.8",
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
    expect(screen.getByText("Tuần thứ 7: em tự làm, app chỉ ghi lại.")).toBeTruthy();
    // No suggestion and no AI coach until the student asks for them.
    expect(screen.getByText("Tuần này em tự chọn bài.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Chọn bài này" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Nhờ AI chọn bài" })).toBeNull();
    fireEvent.click(document.querySelector<HTMLButtonElement>(".gf-option-btn")!);
    expect(screen.getByText("Em tự chọn")).toBeTruthy();
    expect(screen.queryByText(/hợp với em đến đâu/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Chọn bài này" }));
    // Buddy no longer reminds, so the Do Not Disturb guide waits folded.
    expect(screen.getByText("Cách bật Không làm phiền").closest("details")!.open).toBe(false);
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
    expect(screen.getByText("21 phút")).toBeTruthy();
    expect(screen.getByText(/Phiên này em tự canh giờ: số phút/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));
    expect(readResearch().golden[0]).toMatchObject({
      plannedMinutes: 20,
      focusedMinutes: 21,
      endedEarly: false,
      selectedBy: "student",
      supportWeek: 7,
      supportsOn: [],
      version: "fb-golden-1.8",
    });
    // The schedule's start day stays for the next session.
    fireEvent.click(screen.getByRole("button", { name: /Phiên mới/ }));
    expect(readFlow().since).toBe("2026-10-15");
  });

  it("lets the student switch a support back on, and back to the schedule", () => {
    localStorage.setItem(FLOW_KEY, JSON.stringify({ ...newFlow(), since: "2026-10-15" }));
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    const suggestion = screen.getByRole("switch", { name: "App gợi ý bài" });
    expect(suggestion.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(suggestion);
    expect(readFlow().supportOverrides).toEqual({ suggestion: true });
    expect(screen.getByRole("button", { name: "Chọn bài này" })).toBeTruthy();
    expect(screen.getByText("App gợi ý")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Về lại lịch của tuần này" }));
    expect(readFlow().supportOverrides).toEqual({});
    // Asking to see the suggestion once shows it for this session only.
    fireEvent.click(screen.getByRole("button", { name: "Xem gợi ý của app" }));
    expect(screen.getByRole("button", { name: "Chọn bài này" })).toBeTruthy();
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

  it("folds the rule scores, keeps approved and practice tasks apart, and opens the original poster", () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    const whyDetails = screen.getByText("Vì sao là bài này?").closest("details") as HTMLDetailsElement;
    expect(whyDetails.open).toBe(false);

    // Grade buttons, and a filter for who wrote the task
    fireEvent.click(screen.getByRole("button", { name: "Lớp 7" }));
    expect(screen.getByRole("button", { name: "Lớp 7" }).getAttribute("aria-pressed")).toBe("true");
    const approved = "Bài của đề tài, nhóm nghiên cứu đã duyệt";
    const practice = "Bài luyện thêm của ứng dụng, nhóm nghiên cứu chưa duyệt";
    expect(screen.getByRole("heading", { name: approved })).toBeTruthy();
    expect(screen.getByRole("heading", { name: practice })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Bài của đề tài" }));
    expect(screen.getByRole("heading", { name: approved })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: practice })).toBeNull();

    // The original poster, whole
    fireEvent.click(screen.getByRole("button", { name: /Xem áp phích gốc/ }));
    expect(screen.getByRole("dialog", { name: /20 phút tập trung vàng/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Đóng xem ảnh" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    // Do Not Disturb steps for the student's own device in step 2
    fireEvent.click(screen.getByRole("button", { name: "Chọn bài này" }));
    const ios = screen.getByRole("button", { name: /iPhone \/ iPad/ });
    fireEvent.click(ios);
    expect(ios.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Trung tâm điều khiển/)).toBeTruthy();
  });

  it("goes through the pile of tasks one sheet at a time", () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    const title = () => document.getElementById("gf-pick-title")!.textContent;
    const first = title();
    fireEvent.click(screen.getByRole("button", { name: "Đổi bài khác" }));
    expect(title()).not.toBe(first);
    expect(screen.getByText("Em tự chọn")).toBeTruthy();
    expect(readFlow().selectedBy).toBe("student");
    // The suggested task again, picked from the list, counts as the suggestion.
    const suggested = [...document.querySelectorAll<HTMLButtonElement>(".gf-option-btn")].find((b) =>
      b.textContent!.includes(first!),
    )!;
    fireEvent.click(suggested);
    expect(title()).toBe(first);
    expect(readFlow().selectedBy).toBe("recommended");
  });

  it("asks for the open sentence at the end, and opens the next session with it", async () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    await startSession();
    expect(screen.getByText(/kể cả đang giữa câu/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Kết thúc sớm/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kết thúc và tự đánh giá" }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Bỏ qua câu này" }));
    fireEvent.click(screen.getByRole("radio", { name: "Một phần" }));
    fireEvent.click(screen.getByRole("button", { name: "4/5" }));
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Mấy chữ đầu của câu em đang viết dở" }), { target: { value: "Em nghĩ nhân vật buồn vì" } });
    fireEvent.click(screen.getByRole("button", { name: "Để dành câu này" }));
    const kept = readOpenLine()!;
    expect(kept).toMatchObject({ words: "Em nghĩ nhân vật buồn vì", session: "s-1" });

    // The next session: the sentence first, and one press to its own task.
    fireEvent.click(screen.getByRole("button", { name: /Phiên mới/ }));
    expect(screen.getByRole("heading", { name: /em dừng bút ở đây/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Viết tiếp bài này" }));
    expect(readFlow()).toMatchObject({ stage: "prepare", taskId: kept.task, selectedBy: "student" });
  });

  it("does not ask for an open sentence when the student finished the task", async () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    await startSession();
    fireEvent.click(screen.getByRole("button", { name: /Kết thúc sớm/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kết thúc và tự đánh giá" }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Bỏ qua câu này" }));
    fireEvent.click(screen.getByRole("radio", { name: "Hoàn thành" }));
    fireEvent.click(screen.getByRole("button", { name: "4/5" }));
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));
    expect(screen.getByRole("heading", { name: /Bước 5/ })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Câu đang viết dở, cứ để dở" })).toBeNull();
    expect(localStorage.getItem(OPEN_LINE_KEY)).toBeNull();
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
