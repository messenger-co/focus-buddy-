import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProjectPage, { REPORTED } from "./ProjectPage";
import SelectionDemo, { DEMO_PROFILES } from "./SelectionDemo";
import { rankTasks } from "../golden/select";
import { textOf } from "../golden/taskBank";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const page = () =>
  render(
    <MemoryRouter>
      <ProjectPage />
    </MemoryRouter>,
  );

describe("project page", () => {
  it("shows the research title and reported figures as historical, not app data", () => {
    page();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Nghiên cứu hiện tượng Popcorn Brain ở học sinh THCS/,
      }),
    ).toBeTruthy();
    expect(REPORTED).toEqual({ weeks: 7, students: 360, before: 2.63, after: 3.86 });
    const findings = screen.getByRole("heading", { name: "Theo báo cáo nghiên cứu của nhóm" }).closest("section")!;
    const box = within(findings as HTMLElement);
    expect(box.getByText("360")).toBeTruthy();
    expect(box.getByText(/3,86 − 2,63 = 1,23/)).toBeTruthy();
    expect(box.getByText(/không thể quy riêng cho Focus Buddy/)).toBeTruthy();
    expect(box.getByText(/không phải dữ liệu thu từ website/)).toBeTruthy();
    expect(screen.getByText(/không phải chẩn đoán y khoa/)).toBeTruthy();
  });

  it("explains the rules with the weights the selector really uses", () => {
    page();
    const table = screen.getByRole("table");
    const cells = within(table).getAllByRole("cell").map((c) => c.textContent);
    expect(cells).toEqual(expect.arrayContaining(["+3", "+2", "+1.5", "-2", "-3", "-1", "+0.5"]));
    expect(screen.getAllByText(/openai\/gpt-oss-120b/).length).toBeGreaterThan(0);
  });
});

describe("selection demo", () => {
  it("is labelled as simulated and makes no network calls", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    render(<SelectionDemo />);
    expect(screen.getByRole("note").textContent).toMatch(/DỮ LIỆU MÔ PHỎNG/);
    fireEvent.click(screen.getByRole("button", { name: "Hồ sơ mô phỏng B" }));
    fireEvent.click(screen.getByText(/Xem yêu cầu sẽ gửi tới AI/));
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("re-ranks live with the real rules when inputs change", () => {
    render(<SelectionDemo />);
    const top = () => document.querySelector(".pj-ranked > li.top strong")!.textContent;
    const a = DEMO_PROFILES[0];
    const expected = (profile: (typeof DEMO_PROFILES)[number]) =>
      textOf(
        rankTasks({
          grade: profile.grade,
          energy: profile.energy,
          scores: profile.scores,
          history: [],
        })[0].task.title,
      );
    expect(top()).toBe(expected(a));

    // Raise the weakest criterion so another one becomes the lowest.
    const sliders = screen.getAllByRole("slider");
    fireEvent.change(sliders[1], { target: { value: "5" } });
    fireEvent.change(sliders[0], { target: { value: "5" } });
    fireEvent.change(sliders[4], { target: { value: "5" } });
    const changed = { ...a, scores: { ...a.scores, attention: 5, distraction: 5, device: 5 } };
    expect(expected(changed)).not.toBe(expected(a));
    expect(top()).toBe(expected(changed));
    expect(screen.getByRole("button", { name: "Hồ sơ mô phỏng A" }).getAttribute("aria-pressed")).toBe("false");

    // Profile C has two good sessions: the level is raised (capped at 3).
    fireEvent.click(screen.getByRole("button", { name: "Hồ sơ mô phỏng C" }));
    expect(screen.getByText(/Năng lượng em chọn: Cao → độ khó 3\/3/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Năng lượng"), { target: { value: "medium" } });
    expect(screen.getByText(/Hai phiên gần nhất hoàn thành tốt → tăng lên 3\/3/)).toBeTruthy();
  });
});
