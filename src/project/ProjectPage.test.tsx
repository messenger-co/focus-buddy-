import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProjectPage, { OFFICIAL_TITLE, REPORTED } from "./ProjectPage";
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
  it("opens on one plain line, with the registered title and reported figures as historical, not app data", () => {
    page();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Gom sự chú ý về một việc");
    expect(screen.getByText(OFFICIAL_TITLE)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Thử 20 phút tập trung vàng/ }).getAttribute("href")).toBe("/tap-trung-vang");
    expect(REPORTED).toEqual({ weeks: 7, students: 360, before: 2.63, after: 3.86 });
    const findings = screen.getByRole("heading", { name: "Sau 7 tuần, điều gì thay đổi?" }).closest("section")!;
    const box = within(findings as HTMLElement);
    expect(box.getByText(/Theo báo cáo nghiên cứu của nhóm: 1\.338 em trả lời trước, 1\.332 em trả lời sau, trong đó 360 em/)).toBeTruthy();
    expect(box.getByText(/3,86 − 2,63 = 1,23/)).toBeTruthy();
    expect(box.getByText(/không thể quy riêng cho Focus Buddy/)).toBeTruthy();
    expect(box.getByText(/không phải dữ liệu thu từ website/)).toBeTruthy();
    expect(screen.getByText(/không phải chẩn đoán y khoa/)).toBeTruthy();
  });

  it("says each reported share as students out of 100, before and after", () => {
    page();
    const say = () => document.querySelector(".c100-say")!.textContent;
    const lit = () => document.querySelectorAll(".c100-class .is-on").length;
    expect(say()).toBe("Cứ 100 em thì có 68 em tự thấy mình tập trung tốt hoặc rất tốt.");
    expect(lit()).toBe(68);
    expect(screen.getByText(/39,5% trước, 67,5% sau 7 tuần/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Trước" }));
    expect(say()).toContain("40 em");
    expect(lit()).toBe(40);
    fireEvent.click(screen.getByRole("button", { name: "Giải trí trên 2 giờ" }));
    fireEvent.click(screen.getByRole("button", { name: "Sau 7 tuần" }));
    expect(say()).toBe("Cứ 100 em thì có 5 em giải trí trên thiết bị số từ 2 giờ mỗi ngày trở lên.");
    // The exact shares are also a table for screen readers.
    const table = screen.getByRole("table", { name: "Tỷ lệ học sinh trước và sau tác động" });
    expect(within(table).getAllByRole("cell").map((c) => c.textContent)).toEqual([
      "39,5%", "67,5%", "46,8%", "59,83%", "29,7%", "48,8%", "13,5%", "5,03%",
    ]);
  });

  it("states the study design, ethics and four solutions from the report", () => {
    page();
    const design = within(screen.getByRole("heading", { name: "Nghiên cứu được tiến hành thế nào?" }).closest("section")!);
    expect(design.getByText(/One-group Pre-test – Post-test Design/)).toBeTruthy();
    expect(design.getByText(/N = 1\.338; sau tác động N = 1\.332; theo dõi chuyên sâu n = 360/)).toBeTruthy();
    expect(design.getByText(/Điều 4 Thông tư 84\/2026\/TT-BGDĐT.*Phiếu IVd.*mã hóa ẩn danh/)).toBeTruthy();
    expect([...document.querySelectorAll("#thiet-ke .pj-date")].map((d) => d.textContent)).toEqual([
      "Bước 1: 01/09 – 15/09/2026",
      "Bước 2: 16/09 – 30/09/2026",
      "Bước 3: 01/10 – 20/11/2026",
      "Bước 4: 21/11 – 23/11/2026",
      "Bước 5: 24/11 – 25/11/2026",
    ]);
    // The report's own wording of the five steps is kept beside the short one.
    expect(design.getByText(/kiểm định thang đo Bộ chỉ số \(α = 0,84\)/)).toBeTruthy();
    expect(design.getByRole("link", { name: "Mở phiếu khảo sát" }).getAttribute("href")).toBe("/nghien-cuu#khao-sat");

    const model = within(screen.getByRole("heading", { name: "Bốn cách giúp học sinh tập trung hơn" }).closest("section")!);
    expect(model.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/popcorn-detox",
      "/nghien-cuu",
      "/tap-trung-vang",
      "/ba-nha-dong-hanh",
    ]);
    expect(model.getByText(/2\.487\/3\.389 học sinh tham gia \(73,38%\); 1\.873 em hoàn thành trọn vẹn \(75,31%/)).toBeTruthy();
    expect(model.getByText(/3\.047\/3\.389 học sinh \(89,91%\)/)).toBeTruthy();
    expect(model.getByText(/1\.837 gia đình ký “Quy tắc gia đình số”; 513 gia đình/)).toBeTruthy();
    expect(model.getByText(/328\/360 học sinh kích hoạt và sử dụng \(91,1%\); 7\.644 phiên/)).toBeTruthy();
    expect(model.getByText(/89,3% \(293\/328\)/)).toBeTruthy();
    expect(model.getByText(/nền tảng Coze/)).toBeTruthy();
  });

  it("opens one solution at a time", () => {
    page();
    const tab = (name: RegExp) => screen.getByRole("button", { name });
    expect(tab(/^Giải pháp 3/).getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(tab(/^Giải pháp 1/));
    expect(tab(/^Giải pháp 1/).getAttribute("aria-expanded")).toBe("true");
    expect(tab(/^Giải pháp 3/).getAttribute("aria-expanded")).toBe("false");
  });

  it("tabulates the reported before/after figures with their tests", () => {
    page();
    const survey = screen.getByRole("table", { name: /Khảo sát và kiểm tra nhận thức trước, sau tác động/ });
    const row = (name: RegExp) =>
      within(survey)
        .getByRole("rowheader", { name })
        .closest("tr")!
        .querySelectorAll("td");
    expect([...row(/Điểm bài kiểm tra nhận thức/)].map((c) => c.textContent)).toEqual([
      "4,62 ± 1,40",
      "8,72 ± 1,18",
      "t = 80,2; p < 0,001",
    ]);
    expect([...row(/từ 2 giờ\/ngày trở lên/)].map((c) => c.textContent)).toEqual(["13,5%", "5,03%"]);
    expect([...row(/Tự đánh giá tập trung tốt và rất tốt/)].map((c) => c.textContent)).toEqual([
      "39,5%",
      "67,5%",
      "χ² = 214,6; p < 0,001",
    ]);
    expect([...row(/biện pháp phòng tránh/)].map((c) => c.textContent)).toEqual(["29,7%", "48,8%", "—"]);

    const index = screen.getByRole("table", { name: /Bộ chỉ số Popcorn Brain, n = 360/ });
    const cells = within(index).getAllByRole("cell").map((c) => c.textContent);
    expect(cells).toEqual([
      "2,67 ± 0,60", "3,92 ± 0,55",
      "2,42 ± 0,64", "3,79 ± 0,58",
      "2,74 ± 0,59", "3,86 ± 0,54",
      "2,80 ± 0,61", "3,90 ± 0,56",
      "2,52 ± 0,66", "3,83 ± 0,59",
      "2,63 ± 0,46", "3,86 ± 0,41",
    ]);
    expect(screen.getByText(/chưa có nhóm đối chứng độc lập/)).toBeTruthy();
  });

  it("has a chapter rail that scrolls within the page and moves focus", () => {
    const scroll = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scroll;
    try {
      page();
      const rail = within(screen.getByRole("navigation", { name: "Trong trang này" }));
      const links = rail.getAllByRole("link");
      expect(links.map((a) => a.textContent)).toEqual([
        "Vấn đề",
        "Giải pháp",
        "Kết quả",
        "Cách nghiên cứu",
        "Ở trường",
        "Riêng tư, hạn chế",
        "Kỹ thuật",
      ]);
      // Every chapter link names a section that exists on the page.
      for (const a of links) expect(document.getElementById(a.getAttribute("data-chapter")!)?.tagName).toMatch(/^(SECTION|DETAILS)$/);

      fireEvent.click(rail.getByRole("link", { name: "Kết quả" }));
      const findings = document.getElementById("ket-qua")!;
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll.mock.contexts[0]).toBe(findings);
      expect(document.activeElement).toBe(findings);
      expect(within(findings).getByRole("heading", { level: 2 }).textContent).toBe("Sau 7 tuần, điều gì thay đổi?");
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });

  it("explains the rules with the weights the selector really uses", () => {
    page();
    const table = screen.getByRole("table", { name: "Điểm của từng quy tắc" });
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
    expect(screen.getByRole("note").textContent).toMatch(/Dữ liệu mô phỏng/);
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
    expect(screen.getByText(/Năng lượng cao: hợp với bài độ khó 3 trên 3/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Năng lượng"), { target: { value: "medium" } });
    expect(screen.getByText(/Hai phiên gần nhất làm tốt, nên tăng lên độ khó 3 trên 3/)).toBeTruthy();
  });
});
