import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AccountError } from "../account/server";
import type { FocusSession } from "../state";
import type { ClassLights, ClassLive as Live, CodedClass } from "../streak/server";

const server = vi.hoisted(() => ({ sitDown: vi.fn(), standUp: vi.fn(), readLights: vi.fn(), readLive: vi.fn(), setGoal: vi.fn() }));
vi.mock("../streak/server", async (load) => ({ ...(await load<typeof import("../streak/server")>()), ...server }));
import ClassClock from "./ClassClock";
import ClassLive from "./ClassLive";
import { lightsOn } from "./ClassPicture";
import ClassTogether from "./ClassTogether";
import LightEarned from "./LightEarned";
import { LIGHTS_CHANGED, useSitting } from "./useSitting";

const settle = () => act(async () => void (await new Promise((done) => setTimeout(done, 0))));
const session = (id: string, status: FocusSession["status"], secondsAgo = 1, task = "mission:doc-y-chinh") =>
  ({ id, status, task_id: task, started_at: new Date(Date.now() - secondsAgo * 1000).toISOString(), ends_at: "" }) as FocusSession;
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  server.sitDown.mockResolvedValue(null);
  server.standUp.mockResolvedValue(1);
});
afterEach(cleanup);

describe("the lights of a class", () => {
  it("come on with the first session, and all of them only at the goal", () => {
    expect([0, 1, 50, 99, 100, 140].map((lit) => lightsOn(lit, 100))).toEqual([0, 1, 50, 99, 100, 100]);
    expect([1, 499, 500].map((lit) => lightsOn(lit, 500))).toEqual([1, 99, 100]);
    expect(lightsOn(5, 10)).toBe(50);
  });
});

describe("telling the server of a session", () => {
  const follow = (first: FocusSession[], on = true) => renderHook(({ list }) => useSitting(list, on), { initialProps: { list: first } });

  it("says when it begins and whether it was a whole one, once each", async () => {
    const heard = vi.fn();
    window.addEventListener(LIGHTS_CHANGED, heard);
    const hook = follow([]);
    hook.rerender({ list: [session("a", "active")] });
    hook.rerender({ list: [session("a", "active")] });
    expect(server.sitDown).toHaveBeenCalledTimes(1);
    hook.rerender({ list: [session("a", "completed")] });
    await settle();
    expect(server.standUp.mock.calls).toEqual([[true]]);
    expect(heard).toHaveBeenCalledTimes(1);
    hook.rerender({ list: [session("b", "active"), session("a", "completed")] });
    hook.rerender({ list: [session("b", "cancelled"), session("a", "completed")] });
    await settle();
    expect(server.standUp.mock.calls).toEqual([[true], [false]]);
    window.removeEventListener(LIGHTS_CHANGED, heard);
  });

  it("does not begin anew when the page is opened again in the middle, and tells the end then", async () => {
    follow([session("a", "active")]).unmount();
    follow([session("a", "active", 600)]).unmount();
    expect(server.sitDown).toHaveBeenCalledTimes(1);
    follow([session("a", "completed", 1300)]);
    await settle();
    expect(server.standUp).toHaveBeenCalledWith(true);
    // A session the server never heard of cannot be told late.
    localStorage.clear();
    follow([session("c", "active", 600)]);
    expect(server.sitDown).toHaveBeenCalledTimes(1);
  });

  it("waits for the network with the end, and stays silent without a class or for other work", async () => {
    server.standUp.mockRejectedValueOnce(new AccountError("Không kết nối được", undefined, "offline"));
    const hook = follow([session("a", "active")]);
    hook.rerender({ list: [session("a", "completed")] });
    await settle();
    act(() => void window.dispatchEvent(new Event("online")));
    await settle();
    expect(server.standUp.mock.calls).toEqual([[true], [true]]);
    server.sitDown.mockClear();
    follow([session("d", "active")], false);
    follow([session("e", "active", 1, "")]);
    expect(server.sitDown).not.toHaveBeenCalled();
  });
});

describe("twenty minutes for the whole class", () => {
  afterEach(() => vi.useRealTimers());
  it("run on the wall, go on after the picture was closed, and end with a word", () => {
    vi.useFakeTimers({ now: Date.parse("2026-12-28T08:00:00Z") });
    sessionStorage.clear();
    const wall = render(<ClassClock id="k" />);
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 20 phút" }));
    expect(screen.getByRole("timer").textContent).toBe("20:00");
    act(() => void vi.advanceTimersByTime(5 * 60_000));
    expect(screen.getByRole("timer").textContent).toBe("15:00");
    wall.unmount();
    render(<ClassClock id="another" />).unmount();
    render(<ClassClock id="k" />);
    expect(screen.getByRole("timer").textContent).toBe("15:00");
    act(() => void vi.advanceTimersByTime(15 * 60_000 + 500));
    expect(screen.queryByRole("timer")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Hết giờ, dừng bút");
    fireEvent.click(screen.getByRole("button", { name: "Thêm 20 phút" }));
    fireEvent.click(screen.getByRole("button", { name: "Dừng" }));
    expect(screen.getByRole("button", { name: "Bắt đầu 20 phút" })).toBeTruthy();
  });
});

describe("what is shown", () => {
  const lights = (over: Partial<ClassLights> = {}): ClassLights => ({ id: "k", name: "8A", target: 100, lit: 63, mine: 5, sitting: 3, ...over });
  const home = async () => {
    render(
      <MemoryRouter>
        <ClassTogether />
      </MemoryRouter>,
    );
    await settle();
  };
  it("gives a student the numbers of the class and their own, and nothing where the server has no such part", async () => {
    server.readLights.mockResolvedValue([lights()]);
    await home();
    expect(screen.getByRole("region").textContent).toContain("Cả lớp đã làm 63 trên 100 phiên 20 phút. Trong đó có 5 phiên của em. Lúc này 3 bạn đang ngồi học.");
    cleanup();
    server.readLights.mockResolvedValue([lights({ lit: 100 })]);
    await home();
    expect(screen.getByRole("heading").textContent).toBe("Lớp 8A đã thắp sáng cả phố");
    cleanup();
    server.readLights.mockRejectedValue(new AccountError("Phần này chưa mở trên máy chủ.", undefined, "closed"));
    await home();
    expect(document.body.textContent).toBe("");
  });

  it("tells the student at the end of a session what it has lit, once the server has said so", async () => {
    server.readLights.mockResolvedValue([lights({ lit: 64 })]);
    render(<LightEarned />);
    await settle();
    act(() => void window.dispatchEvent(new Event(LIGHTS_CHANGED)));
    await settle();
    expect(screen.getByRole("status").textContent).toBe("Em vừa thắp thêm đèn cho lớp 8A64 trên 100 phiên 20 phút");
  });

  it("gives the teacher names of those who sit, but none on the wall", async () => {
    const live: Live = { target: 100, lit: 63, today: 6, students: 47, sitting: [{ name: "Minh An", since: new Date(Date.now() - 5 * 60_000).toISOString() }] };
    server.readLive.mockResolvedValue(live);
    render(<ClassLive one={{ id: "k", key: "aaaaaaaa", name: "8A", code: "K7M4PX", students: [] } as CodedClass} />);
    await settle();
    expect(screen.getByRole("listitem").textContent).toBe("Minh An 5 phút");
    fireEvent.click(screen.getByRole("button", { name: "Chiếu lên bảng" }));
    await settle();
    const wall = screen.getByRole("dialog");
    expect(wall.textContent).toContain("1 em đang ngồi 20 phút");
    expect(wall.textContent).not.toContain("Minh An");
    expect(wall.querySelectorAll(".cl-lamps i")).toHaveLength(47);
    fireEvent.click(screen.getByRole("button", { name: "Đóng" }));
    fireEvent.change(screen.getByLabelText("Số phiên để thắp sáng cả phố"), { target: { value: "150" } });
    fireEvent.click(screen.getByRole("button", { name: "Đổi số phiên" }));
    await settle();
    expect(server.setGoal).toHaveBeenCalledWith("k", 150, false);
    expect(screen.getByText("Đã đổi số phiên.")).toBeTruthy();
  });
});
