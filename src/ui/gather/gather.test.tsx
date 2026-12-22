import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import HoldGather from "./HoldGather";
import { arrived, flight, makeKernels, MAX_LAG, ringPoint, threadPoint } from "./kernels";

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("data-motion");
});

describe("kernels", () => {
  it("scatters the same way for the same seed, inside its zone", () => {
    const zone = { x0: 0.1, x1: 0.5, y0: 0.2, y1: 0.8 };
    const field = makeKernels(30, 9, zone);
    expect(field).toEqual(makeKernels(30, 9, zone));
    expect(field).not.toEqual(makeKernels(30, 10, zone));
    expect(field).toHaveLength(30);
    for (const k of field) {
      expect(k.x).toBeGreaterThanOrEqual(zone.x0);
      expect(k.x).toBeLessThanOrEqual(zone.x1);
      expect(k.y).toBeGreaterThanOrEqual(zone.y0);
      expect(k.y).toBeLessThanOrEqual(zone.y1);
    }
  });

  it("brings every kernel in by the time the field is gathered, none before it starts", () => {
    for (const lag of [0, 0.2, MAX_LAG]) {
      expect(arrived(0, lag)).toBe(0);
      expect(arrived(1, lag)).toBe(1);
      expect(arrived(0.7, lag)).toBeGreaterThanOrEqual(arrived(0.5, lag));
    }
  });

  it("runs the thread across the field and closes the ring", () => {
    expect(threadPoint(0, 800, 400)[0]).toBe(0);
    expect(threadPoint(1, 800, 400)[0]).toBe(800);
    const [x0, y0] = ringPoint(0, 400, 400);
    const [x1, y1] = ringPoint(1, 400, 400);
    expect(x1).toBeCloseTo(x0);
    expect(y1).toBeCloseTo(y0);
    expect(y0).toBeLessThan(200); // twelve o'clock
  });

  it("draws the ring round another middle when asked", () => {
    const [x, y] = ringPoint(0, 400, 300, 0.2, [0.25, 0.4]);
    const [, bottom] = ringPoint(0.5, 400, 300, 0.2, [0.25, 0.4]);
    expect(x).toBeCloseTo(100);
    expect((y + bottom) / 2).toBeCloseTo(120);
  });

  it("lets a kernel fly out of its point: from nothing, outwards, and gone at the end", () => {
    expect(flight(0).out).toBeCloseTo(0);
    expect(flight(0).alpha).toBeCloseTo(0);
    expect(flight(1).alpha).toBeCloseTo(0);
    expect(flight(0.6).out).toBeGreaterThan(flight(0.2).out);
    expect(flight(0.5).alpha).toBeGreaterThan(0.5);
  });
});

describe("hold to gather", () => {
  it("says so when the hold is let go too soon", () => {
    render(<HoldGather />);
    const button = screen.getByRole("button", { name: "Nhấn giữ để gom lại" });
    fireEvent.pointerDown(button);
    expect(screen.getByRole("status").textContent).toMatch(/Giữ nguyên/);
    act(() => {
      window.dispatchEvent(new Event("pointerup"));
    });
    expect(screen.getByRole("status").textContent).toMatch(/Buông ra là sự chú ý tản đi ngay/);
  });

  it("works from the keyboard, and in one press with reduced motion", () => {
    document.documentElement.dataset.motion = "off";
    render(<HoldGather />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Nhấn giữ để gom lại" }), { key: " " });
    expect(screen.getByRole("status").textContent).toMatch(/Đó là tập trung/);
    fireEvent.click(screen.getByRole("button", { name: "Thả ra, thử lại" }));
    expect(screen.getByRole("button", { name: "Nhấn giữ để gom lại" })).toBeTruthy();
  });
});
