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

  it("states the study design, ethics and four solutions from the report", () => {
    page();
    const design = within(screen.getByRole("heading", { name: "Nghiên cứu được tiến hành thế nào?" }).closest("section")!);
    expect(design.getByText(/One-group Pre-test – Post-test Design/)).toBeTruthy();
    expect(design.getByText(/N = 1\.338; sau tác động N = 1\.332; theo dõi chuyên sâu n = 360/)).toBeTruthy();
    expect(design.getByText(/Điều 4 Thông tư 84\/2026\/TT-BGDĐT.*Phiếu IVd.*mã hóa ẩn danh/)).toBeTruthy();
    expect(design.getAllByRole("listitem").map((li) => li.querySelector(".pj-date")?.textContent)).toEqual([
      "Bước 1 · 01/09 – 15/09/2026",
      "Bước 2 · 16/09 – 30/09/2026",
      "Bước 3 · 01/10 – 20/11/2026",
      "Bước 4 · 21/11 – 23/11/2026",
      "Bước 5 · 24/11 – 25/11/2026",
    ]);
    expect(design.getByRole("link", { name: "Mở phiếu khảo sát" }).getAttribute("href")).toBe("/nghien-cuu#khao-sat");

    const model = within(screen.getByRole("heading", { name: "Bốn giải pháp trong báo cáo và trong ứng dụng" }).closest("section")!);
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
        "Thiết kế nghiên cứu",
        "Bốn giải pháp",
        "Kết quả",
        "Năm giai đoạn",
        "Bản mô phỏng",
        "Thuật toán",
        "Dữ liệu đi đâu",
        "Quyền riêng tư",
        "Phiên bản",
      ]);
      // Every chapter link names a section that exists on the page.
      for (const a of links) expect(document.getElementById(a.getAttribute("data-chapter")!)?.tagName).toBe("SECTION");

      fireEvent.click(rail.getByRole("link", { name: "Kết quả" }));
      const findings = document.getElementById("ket-qua")!;
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll.mock.contexts[0]).toBe(findings);
      expect(document.activeElement).toBe(findings);
      expect(within(findings).getByRole("heading", { level: 2 }).textContent).toBe("Theo báo cáo nghiên cứu của nhóm");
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
