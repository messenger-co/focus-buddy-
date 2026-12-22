import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { URGE_CURVE_ID } from "./paths";
import ResearchProgress from "./ResearchProgress";
import { addAssessment, addGolden, addUsage, emptyResearch, grantConsent, setScreenTime, startJournal, type ResearchData } from "./store";

afterEach(cleanup);
const show = (data: ResearchData, at = "/hanh-trinh") => {
  cleanup();
  return render(
    <MemoryRouter initialEntries={[at]}>
      <ResearchProgress data={data} />
    </MemoryRouter>,
  );
};
const joined = () => grantConsent(emptyResearch());
const session = (data: ResearchData, date: string, extra: Partial<Parameters<typeof addGolden>[1]> = {}) =>
  addGolden(data, {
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
    distractions: 0,
    focusRating: 4,
    feedbackSource: "rules",
    ...extra,
  });
const question = (name: RegExp) => screen.getByRole("button", { name });
const picture = () => within(screen.getByRole("region"));

describe("the five questions of the progress page", () => {
  it("says what will bring each answer while nothing is saved, and claims nothing", () => {
    show(joined());
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("link")).toHaveLength(5);
    expect(screen.getByRole("link", { name: /Em có ít xao nhãng hơn không\?/ }).getAttribute("href")).toBe("/tap-trung-vang/nhiem-vu");
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByText(/không dùng để chẩn đoán hay để kết luận Focus Buddy có hiệu quả/)).toBeTruthy();
    // Before joining, every one of them starts with the research record.
    show(emptyResearch());
    for (const link of within(screen.getByRole("list")).getAllByRole("link"))
      expect(link.getAttribute("href")).toBe("/nghien-cuu#tham-gia");
  });

  it("compares the first and the latest self-rating star by star", () => {
    let data = addAssessment(joined(), { attention: 2, distraction: 2, reading: 3, persistence: 3, device: 2 });
    show(data);
    expect(question(/Lần đầu trung bình 2,40 sao/)).toBeTruthy();
    expect(picture().queryByText("2 lên 4 sao")).toBeNull();

    data = addAssessment(data, { attention: 4, distraction: 1, reading: 3, persistence: 3, device: 5 });
    show(data);
    expect(question(/Có, từ 2,40 lên 3,20 sao/)).toBeTruthy();
    expect(picture().getByText("2 lên 4 sao")).toBeTruthy();
    expect(picture().getByText("2 xuống 1 sao")).toBeTruthy();
    expect(picture().getAllByText("Vẫn 3 sao")).toHaveLength(2);
    const table = picture().getByRole("table", { name: "Lần đầu so với lần gần nhất" });
    expect(within(table).getByRole("row", { name: "Trung bình 2,40 3,20 +0,80" })).toBeTruthy();

    // A third rating draws the line; every point can be read with the keyboard.
    data = addAssessment(data, { attention: 3, distraction: 3, reading: 3, persistence: 3, device: 3 });
    show(data);
    const points = within(picture().getByRole("group", { name: /từ 2,40 \(lần đầu\) đến 3,00 \(gần nhất\), 3 lần tự chấm/ })).getAllByRole("button");
    points[2].focus();
    fireEvent.keyDown(points[2], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(points[1]);
    expect(picture().getByText(/: 3,20\.$/)).toBeTruthy();
  });

  it("names the purpose with most minutes and keeps the numbers in a table", () => {
    let data = startJournal(joined(), "2026-12-01");
    const entry = { device: "Máy", tasks: "", distractions: "", coping: "", completion: "done" as const };
    data = addUsage(data, { ...entry, date: "2026-12-01", start: "19:00", end: "19:30", purpose: "study" });
    data = addUsage(data, { ...entry, date: "2026-12-02", start: "20:00", end: "21:30", purpose: "entertainment" });
    show(data);
    expect(question(/Giải trí, 75% thời gian em đã ghi/)).toBeTruthy();
    expect(picture().getByText(/Tổng 2 giờ dùng máy/)).toBeTruthy();
    expect(picture().getByText("25%")).toBeTruthy();
    expect(picture().getByText(/Tỷ lệ = phút của mục đích ÷ tổng phút đã ghi/)).toBeTruthy();
    // A heading, the seven days and their sum.
    expect(picture().getAllByRole("row")).toHaveLength(9);
    fireEvent.click(picture().getByRole("button", { name: /^Thứ Tư 02\/12: 1 giờ 30 phút, gồm giải trí 1 giờ 30 phút$/ }));
    expect(picture().getByText(/^Thứ Tư 02\/12: 1 giờ 30 phút/)).toBeTruthy();
  });

  it("sets the journal beside what the phone measured", () => {
    let data = startJournal(joined(), "2026-12-01");
    data = addUsage(data, { device: "Máy", tasks: "", distractions: "", coping: "", completion: "done", date: "2026-12-01", start: "19:00", end: "19:30", purpose: "study" });
    data = setScreenTime(data, "2026-12-01", 45);
    show(data);
    fireEvent.click(question(/Còn 15 phút máy đo được mà em chưa ghi/));
    expect(picture().getByText("Ghi 30, máy đo 45 phút")).toBeTruthy();
    expect(picture().getByRole("row", { name: "01/12 30 45 +15" })).toBeTruthy();
  });

  it("compares distractions and labels measured and self-reported values", () => {
    let data = session(joined(), "2026-12-01", { distractions: 3, completion: "partial" });
    show(data);
    expect(question(/Phiên đầu 3 lần xao nhãng\. Thêm một phiên nữa là so được/)).toBeTruthy();

    data = session(data, "2026-12-02", { distractions: 1 });
    show(data);
    expect(question(/Có, từ 3 xuống 1 lần mỗi phiên/)).toBeTruthy();
    const fact = (name: string) => picture().getByText(name).closest("div")!.textContent;
    expect(fact("Phiên em ghi là hoàn thành")).toContain("50%");
    expect(fact("Số phút trung bình mỗi phiên")).toContain("Theo đồng hồ của app: tổng số phút ÷ số phiên");
    expect(fact("Số lần xao nhãng trung bình mỗi phiên")).toContain("Theo số em tự ghi");
    expect(picture().getByText(/Đồng hồ chạy không có nghĩa là em tập trung suốt thời gian đó/)).toBeTruthy();
    expect(picture().getByRole("button", { name: "Phiên 2, ngày 02/12: ngồi 20 phút, 1 lần xao nhãng" })).toBeTruthy();
    // Sessions saved before the tally existed cannot answer the question about urges.
    expect(screen.getByRole("link", { name: /Em có bớt muốn cầm điện thoại không\?/ })).toBeTruthy();

    // More of them is said just as plainly.
    show(session(data, "2026-12-03", { distractions: 6 }));
    expect(question(/Chưa, từ 3 lên 6 lần mỗi phiên/)).toBeTruthy();
  });

  it("opens the phone-urge curve from its link, week by week from the tally", () => {
    let data = session(joined(), "2026-12-01", { distractions: 5, phoneUrges: 4 });
    data = session(data, "2026-12-08", { distractions: 5, phoneUrges: 2 });
    show(data, `/hanh-trinh#${URGE_CURVE_ID}`);
    expect(question(/Em có bớt muốn cầm điện thoại không\?/).getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(URGE_CURVE_ID)?.tagName).toBe("H3");
    expect(
      picture().getByRole("group", { name: /muốn cầm điện thoại trung bình mỗi phiên theo tuần, từ 4 \(tuần 1\) đến 2 \(tuần 2\)/ }),
    ).toBeTruthy();
    expect(picture().getByText(/không phải phép đo hay chẩn đoán/)).toBeTruthy();
    // Another question can be opened from there.
    fireEvent.click(question(/Em có ít xao nhãng hơn không\?/));
    expect(question(/Em có bớt muốn cầm điện thoại không\?/).getAttribute("aria-expanded")).toBe("false");
    expect(picture().getByText("Phiên đầu: 5 lần xao nhãng.")).toBeTruthy();
  });
});
