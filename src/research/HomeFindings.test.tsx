import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HomeFindings from "./HomeFindings";

afterEach(cleanup);

describe("homepage findings", () => {
  it("shows the report's figures with their qualification and a link to the tables", () => {
    render(
      <MemoryRouter>
        <HomeFindings />
      </MemoryRouter>,
    );
    const section = within(screen.getByRole("region", { name: /Sau 7 tuần tác động/ }));
    expect(section.getByText(/N = 1\.338 trước và N = 1\.332 sau tác động; 360 em/)).toBeTruthy();
    expect(section.getByText("8,72")).toBeTruthy();
    expect(section.getByText("88,44%")).toBeTruthy();
    expect(section.getByText("3,86")).toBeTruthy();
    expect(section.getByText("70,9%")).toBeTruthy();

    // The chart is a table, so the values are readable without the bars.
    const table = section.getByRole("table", { name: "Tỷ lệ học sinh trước và sau tác động" });
    const row = (name: RegExp) =>
      [...within(table).getByRole("rowheader", { name }).closest("tr")!.querySelectorAll("td")].map((c) =>
        c.textContent?.replace(/^(Trước|Sau): /, ""),
      );
    expect(row(/tập trung tốt và rất tốt/)).toEqual(["39,5%", "67,5%"]);
    expect(row(/dưới 1 giờ\/ngày/)).toEqual(["46,8%", "59,83%"]);
    expect(row(/biện pháp phòng tránh/)).toEqual(["29,7%", "48,8%"]);
    expect(row(/từ 2 giờ\/ngày trở lên/)).toEqual(["13,5%", "5,03%"]);

    expect(section.getByText(/không phải dữ liệu thu từ website/)).toBeTruthy();
    expect(section.getByText(/chưa có nhóm đối chứng/)).toBeTruthy();
    expect(section.getByRole("link", { name: "Xem bảng số liệu và kiểm định" }).getAttribute("href")).toBe(
      "/gioi-thieu-du-an#pj-findings",
    );
  });
});
