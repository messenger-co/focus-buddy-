import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { FocusPlan } from "../focus3/model";
import type { FocusSession } from "../state";
import FamilyGoldenPage from "../family/FamilyGoldenPage";
import { emptyResearch, grantConsent, readResearch, writeResearch } from "../research/store";
import GoldenFocus from "./GoldenFocus";
import { FLOW_KEY, newFlow } from "./flow";
import { resetFamilyRooms } from "./useFamilyRoom";

// Both devices meet in an in-memory stand-in for Supabase Realtime presence.
vi.mock("../cloud", async (importOriginal) => {
  const { fakeRealtime } = await import("./testRealtime");
  return { ...(await importOriginal<typeof import("../cloud")>()), supabase: fakeRealtime().client };
});

const MIN = 60_000;
const NOW = Date.parse("2026-12-02T08:00:00Z");

function Student() {
  const [rows, setRows] = useState<FocusSession[]>([]);
  const end = (status: "completed" | "cancelled", minutes: number) =>
    setRows((old) =>
      old.map((s) =>
        s.status === "active"
          ? { ...s, status, [status === "completed" ? "completed_at" : "cancelled_at"]: new Date(NOW + minutes * MIN).toISOString() }
          : s,
      ),
    );
  const buddy = {
    loading: false,
    progress: { focus_sessions: rows },
    startFocus: async (plan: FocusPlan) => {
      const session: FocusSession = {
        id: "s-1",
        started_at: new Date(NOW).toISOString(),
        ends_at: new Date(NOW + plan.minutes * MIN).toISOString(),
        status: "active",
        mode: plan.mode,
        minutes: plan.minutes,
        goal: plan.goal,
        task_id: plan.taskId,
      };
      setRows([session]);
      return session;
    },
    changeFocus: vi.fn(async () => undefined),
    completeFocus: async () => {
      end("completed", 21);
      return { awarded_xp: 0 };
    },
    cancelFocus: async () => {
      end("cancelled", 6);
      return { cancelled: true };
    },
  };
  return (
    <MemoryRouter>
      <GoldenFocus buddy={buddy as never} now={NOW} />
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  // Week 5 of the schedule: the student times the session and presses "Em đã xong".
  localStorage.setItem(FLOW_KEY, JSON.stringify({ ...newFlow(), since: "2026-10-30" }));
});
afterEach(() => {
  cleanup();
  resetFamilyRooms();
});

async function openRoomAndJoin() {
  const kid = within(render(<Student />).container);
  const mom = within(
    render(
      <MemoryRouter>
        <FamilyGoldenPage />
      </MemoryRouter>,
    ).container,
  );
  fireEvent.click(kid.getByRole("button", { name: "Chọn nhiệm vụ này" }));
  fireEvent.click(kid.getByRole("button", { name: "Tạo mã cho bố mẹ" }));
  const code = document.querySelector(".gf-family-code")!.textContent!;
  expect(code).toMatch(/^\d{4}$/);
  expect(kid.getByText("Đang chờ bố mẹ vào phòng…")).toBeTruthy();

  fireEvent.change(mom.getByLabelText("Mã 4 số trên máy của con"), { target: { value: code } });
  fireEvent.click(mom.getByRole("button", { name: "Vào phòng" }));
  expect(mom.getByText("Con đang chuẩn bị phiên 20 phút.")).toBeTruthy();
  expect(kid.getByText("Bố mẹ đã vào phòng, đang chuẩn bị.")).toBeTruthy();
  const ready = mom.getByRole("button", { name: "Bố mẹ sẵn sàng" }) as HTMLButtonElement;
  expect(ready.disabled).toBe(true);
  for (const box of mom.getAllByRole("checkbox")) fireEvent.click(box);
  fireEvent.click(ready);
  expect(kid.getByText(/^Bố mẹ đã sẵn sàng/)).toBeTruthy();

  for (const box of kid.getAllByRole("checkbox")) fireEvent.click(box);
  await act(async () => {
    fireEvent.click(kid.getByRole("button", { name: /Bắt đầu 20 phút/ }));
  });
  expect(kid.getByText(/Phiên gia đình: bố mẹ cũng đang cất máy/)).toBeTruthy();
  expect(mom.getByText("Con đang làm phiên 20 phút.")).toBeTruthy();
  return { kid, mom };
}

describe("Con canh giờ cho bố mẹ", () => {
  it("counts the family session only once the parent also finishes", async () => {
    writeResearch(grantConsent(emptyResearch()));
    const { kid, mom } = await openRoomAndJoin();
    await act(async () => {
      fireEvent.click(kid.getByRole("button", { name: /Em đã xong/ }));
    });
    expect(mom.getByText("Con đã xong phiên 20 phút.")).toBeTruthy();
    fireEvent.click(kid.getByRole("button", { name: "Bỏ qua câu này" }));
    expect(kid.getByText("Chưa được tính: cần bố mẹ bấm xong mà không cầm máy.")).toBeTruthy();

    fireEvent.click(mom.getByRole("button", { name: "Không, bố mẹ đã xong" }));
    expect(mom.getByText("Được tính: cả nhà cùng xong phiên Giờ vàng.")).toBeTruthy();
    expect(kid.getByText("Bố mẹ đã xong, không cầm máy.")).toBeTruthy();
    expect(kid.getByText("Được tính: cả hai cùng xong.")).toBeTruthy();
    fireEvent.click(kid.getByRole("button", { name: "Xem phản hồi" }));
    expect(readResearch().golden[0]).toMatchObject({ family: "both-done", focusedMinutes: 21, version: "fb-golden-1.5" });
    expect(kid.getByText("Được tính: cả hai cùng xong")).toBeTruthy();

    // The next session is a new round: the parent gets ready again.
    fireEvent.click(kid.getByRole("button", { name: /Phiên mới/ }));
    expect(mom.getByText("Con đang chuẩn bị phiên 20 phút.")).toBeTruthy();
    expect((mom.getByRole("button", { name: "Bố mẹ sẵn sàng" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("does not count it when the student stops early", async () => {
    writeResearch(grantConsent(emptyResearch()));
    const { kid, mom } = await openRoomAndJoin();
    fireEvent.click(kid.getByRole("button", { name: /Kết thúc sớm/ }));
    await act(async () => {
      fireEvent.click(kid.getByRole("button", { name: "Kết thúc và tự đánh giá" }));
    });
    expect(mom.getByText("Con đã dừng phiên trước 20 phút.")).toBeTruthy();
    fireEvent.click(mom.getByRole("button", { name: "Không, bố mẹ đã xong" }));
    expect(mom.getByText(/Phiên này chưa được tính/)).toBeTruthy();
    fireEvent.click(kid.getByRole("button", { name: "Bỏ qua câu này" }));
    expect(kid.getByText("Chưa được tính: phiên của em dừng trước 20 phút.")).toBeTruthy();
    fireEvent.click(kid.getByRole("button", { name: "Xem phản hồi" }));
    expect(readResearch().golden[0].family).toBe("not-both");
  });
});
