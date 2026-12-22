import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { STUDY_STEPS } from "./report";
import SessionStory from "./SessionStory";
import { span } from "./StudyPath";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const story = () =>
  render(
    <MemoryRouter>
      <SessionStory />
    </MemoryRouter>,
  );

describe("the scroll story of one session", () => {
  it("starts with the phone face up, and names its four steps in order", () => {
    // jsdom has no IntersectionObserver, which the page takes as "no motion".
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
    const { container } = story();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Chọn một việc trên giấy",
      "Úp điện thoại xuống",
      "Làm trọn 20 phút",
      "Tự nhìn lại",
    ]);
    expect(container.querySelector<HTMLElement>(".sy-desk")!.dataset.phone).toBe("up");
    expect(screen.getByRole("button", { name: "Chọn một việc trên giấy" }).getAttribute("aria-current")).toBe("step");
    expect(screen.getByRole("link", { name: "Bắt đầu 20 phút" }).getAttribute("href")).toBe("/tap-trung-vang");
  });

  it("shows everything at once when motion is off", () => {
    const { container } = story();
    const list = within(screen.getByRole("list"));
    expect(list.getAllByRole("listitem").every((li) => li.hasAttribute("data-on"))).toBe(true);
    expect(list.queryAllByRole("button")).toHaveLength(0);
    const desk = container.querySelector<HTMLElement>(".sy-desk")!;
    expect(desk.dataset.phone).toBe("down");
    expect(desk.style.getPropertyValue("--fill")).toBe("1.000");
  });
});

describe("the calendar strip of the study", () => {
  it("lays the five steps end to end, with the seven weeks as the long one", () => {
    const spans = STUDY_STEPS.map((s) => span(s.dates));
    expect(spans.map((s) => s.days)).toEqual([15, 15, 51, 3, 2]);
    spans.slice(1).forEach((s, i) => expect(s.from).toBe(spans[i].from + spans[i].days));
  });
});
