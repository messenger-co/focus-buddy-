import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { FocusPlan } from "../focus3/model";
import type { FocusSession } from "../state";
import { emptyResearch, grantConsent, readResearch, writeResearch } from "../research/store";
import GoldenFocus from "./GoldenFocus";
import { FLOW_KEY, readFlow } from "./flow";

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
  };
  return (
    <MemoryRouter>
      <GoldenFocus buddy={buddy as never} now={now} />
    </MemoryRouter>
  );
}

async function startSession() {
  fireEvent.click(screen.getByRole("button", { name: "Chọn nhiệm vụ này" }));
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
    expect(screen.getByRole("timer").getAttribute("aria-label")).toBe("Còn 20:00");
    expect(document.documentElement.classList.contains("golden-zen-open")).toBe(true);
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
    expect(screen.getByText(/7\/20 \(dừng sớm\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: "Một phần" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm một lần" }));
    fireEvent.click(screen.getByRole("button", { name: "Thêm một lần" }));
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
      focusRating: 4,
      selectedBy: "recommended",
      aiPersonalized: false,
      feedbackSource: "rules",
      version: "fb-golden-1.0",
    });
    expect(screen.getByText(/Đã lưu vào hồ sơ nghiên cứu/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Phiên mới/ }));
    expect(readFlow().history).toHaveLength(1);
    expect(screen.getByRole("heading", { name: /Bước 1/ })).toBeTruthy();
  });

  it("does not create research records without consent", async () => {
    render(<Harness now={Date.parse("2026-12-02T08:00:00Z")} />);
    await startSession();
    fireEvent.click(screen.getByRole("button", { name: /Kết thúc sớm/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kết thúc và tự đánh giá" }));
    });
    fireEvent.click(screen.getByRole("button", { name: "Xem phản hồi" }));
    expect(readResearch().golden).toHaveLength(0);
    expect(screen.getByText(/không được lưu vào hồ sơ nghiên cứu/)).toBeTruthy();
    expect(localStorage.getItem(FLOW_KEY)).toContain('"stage":"feedback"');
  });
});
