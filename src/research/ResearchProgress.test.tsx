import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResearchProgress from "./ResearchProgress";
import { addAssessment, addGolden, addUsage, emptyResearch, grantConsent, startJournal } from "./store";

afterEach(cleanup);
const show = (data: ReturnType<typeof emptyResearch>) =>
  render(
    <MemoryRouter>
      <ResearchProgress data={data} />
    </MemoryRouter>,
  );

describe("research progress charts", () => {
  it("explains that it is self-tracking and not evidence of effectiveness", () => {
    show(emptyResearch());
    expect(screen.getByText(/Chưa có dữ liệu để vẽ biểu đồ/)).toBeTruthy();
    let data = addAssessment(grantConsent(emptyResearch()), { attention: 2, distraction: 2, reading: 3, persistence: 3, device: 2 });
    cleanup();
    show(data);
    expect(screen.getByText(/không dùng để chẩn đoán hay để kết luận Focus Buddy có hiệu quả/)).toBeTruthy();
    expect(screen.getByText("Chỉ số ban đầu")).toBeTruthy();
    expect(screen.getByText("2,40")).toBeTruthy();

    data = addAssessment(data, { attention: 4, distraction: 3, reading: 3, persistence: 3, device: 3 });
    cleanup();
    show(data);
    expect(screen.getByRole("img", { name: /từ 2,40 \(ban đầu\) đến 3,20 \(gần nhất\)/ })).toBeTruthy();
    expect(screen.getByText(/2,40 → 3,20 \(\+0,80\)/)).toBeTruthy();
    // Every point is reachable by keyboard, with the same text as on hover.
    const point = screen.getByLabelText(/gần nhất: 3,20/);
    fireEvent.focus(point);
    expect(document.querySelector(".pb-tip")?.textContent).toContain("3,20");
  });

  it("shows journal minutes with formulas and a data table", () => {
    let data = startJournal(grantConsent(emptyResearch()), "2026-12-01");
    data = addUsage(data, { date: "2026-12-01", device: "Máy", start: "19:00", end: "19:30", purpose: "study", tasks: "", distractions: "", coping: "", completion: "done" });
    data = addUsage(data, { date: "2026-12-02", device: "Máy", start: "20:00", end: "21:30", purpose: "entertainment", tasks: "", distractions: "", coping: "", completion: "done" });
    show(data);
    expect(screen.getByText("120 phút")).toBeTruthy();
    expect(screen.getByText("25%")).toBeTruthy();
    expect(screen.getByText("75%")).toBeTruthy();
    expect(screen.getByText(/Tỷ lệ = phút của mục đích ÷ tổng phút đã ghi/)).toBeTruthy();
    expect(screen.getAllByRole("row")).toHaveLength(8);
  });

  it("summarises golden sessions, labelling measured and self-reported values", () => {
    let data = grantConsent(emptyResearch());
    for (const [i, distractions] of [3, 1].entries())
      data = addGolden(data, {
        date: "2026-12-0" + (i + 1),
        startedAt: `2026-12-0${i + 1}T08:00:00.000Z`,
        taskId: "doc-tom-tat",
        taskType: "doc-hieu",
        selectedBy: "recommended",
        aiPersonalized: false,
        plannedMinutes: 20,
        focusedMinutes: 20,
        pausedMinutes: 0,
        endedEarly: false,
        completion: i ? "done" : "partial",
        distractions,
        focusRating: 4,
        feedbackSource: "rules",
      });
    show(data);
    expect(screen.getByText("50%")).toBeTruthy();
    expect(screen.getByText("Số phút trung bình mỗi phiên")).toBeTruthy();
    expect(screen.getByText("Theo đồng hồ của app")).toBeTruthy();
    expect(screen.getByText("Số lần xao nhãng trung bình mỗi phiên")).toBeTruthy();
    expect(screen.getByText("Theo số em tự ghi")).toBeTruthy();
    // The formulas stay on the page, folded under "Cách tính".
    expect(screen.getByText("Số phút trung bình = tổng phút đồng hồ chạy ÷ số phiên.")).toBeTruthy();
    expect(screen.getByRole("img", { name: /Số lần xao nhãng qua 2 phiên, từ 3 đến 1/ })).toBeTruthy();
    // Sessions saved before the tally existed draw no urge curve.
    expect(screen.queryByRole("heading", { name: "Số lần muốn cầm điện thoại, theo tuần" })).toBeNull();
  });

  it("draws the phone-urge curve week by week from the tally", () => {
    let data = grantConsent(emptyResearch());
    for (const [date, phoneUrges] of [["2026-12-01", 4], ["2026-12-08", 2]] as const)
      data = addGolden(data, {
        date,
        startedAt: `${date}T08:00:00.000Z`,
        taskId: "doc-tom-tat",
        taskType: "doc-hieu",
        selectedBy: "recommended",
        aiPersonalized: false,
        plannedMinutes: 20,
        focusedMinutes: 20,
        pausedMinutes: 0,
        endedEarly: false,
        completion: "done",
        distractions: 5,
        phoneUrges,
        focusRating: 4,
        feedbackSource: "rules",
      });
    show(data);
    expect(screen.getByRole("heading", { name: "Số lần muốn cầm điện thoại, theo tuần" })).toBeTruthy();
    expect(screen.getByText("Số lần muốn cầm điện thoại trung bình mỗi phiên")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: /muốn cầm điện thoại trung bình mỗi phiên theo tuần, từ 4 \(tuần 1\) đến 2 \(tuần 2\)/ }),
    ).toBeTruthy();
  });
});
