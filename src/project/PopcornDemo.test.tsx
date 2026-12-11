import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PopcornDemo from "./PopcornDemo";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const view = () =>
  render(
    <MemoryRouter>
      <PopcornDemo />
    </MemoryRouter>,
  );

describe("20-second popcorn brain illustration", () => {
  it("shows made-up notifications while the passage is read, then asks about it", () => {
    const { container } = view();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 20 giây" }));
    expect(container.querySelector(".pd-passage")?.textContent).toMatch(/bảy chú chim sẻ/);
    expect(container.querySelector(".pd-note")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1_300);
    });
    const note = container.querySelector<HTMLButtonElement>(".pd-note");
    expect(note).not.toBeNull();
    fireEvent.click(note!);
    fireEvent.click(note!); // a second click on the same notification is not counted again

    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(container.querySelector(".pd-note")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "7 chú chim sẻ" }));

    const summary = container.querySelector(".pd-summary")?.textContent ?? "";
    expect(summary).toMatch(/^8 thông báo đã hiện lên, em bấm vào 1\./);
    expect(summary).toMatch(/Em nhớ đúng/);
    expect(screen.getByRole("link", { name: "Thử 20 phút tập trung vàng" }).getAttribute("href")).toBe("/tap-trung-vang");
  });

  it("gives the answer after a wrong choice and can run again", () => {
    const { container } = view();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 20 giây" }));
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    fireEvent.click(screen.getByRole("button", { name: "5 chú chim sẻ" }));
    expect(container.querySelector(".pd-summary")?.textContent).toMatch(/em bấm vào 0\. Đáp án: Minh đếm được 7 chú chim sẻ/);

    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(container.querySelector(".pd-passage")).not.toBeNull();
  });

  it("stops early and leaves no timers running", () => {
    const { container } = view();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 20 giây" }));
    fireEvent.click(screen.getByRole("button", { name: "Dừng" }));
    act(() => {
      vi.advanceTimersByTime(25_000);
    });
    expect(container.querySelector(".pd-note")).toBeNull();
    expect(screen.getByRole("button", { name: "Bắt đầu 20 giây" })).toBeTruthy();
  });
});
