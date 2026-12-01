import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Answer } from "./Answer";

describe("assistant answer formatting", () => {
  it("renders simple tables, quotes and rules instead of raw pipes", () => {
    const text = [
      "## So sánh",
      "| Chất | Trạng thái |",
      "| --- | --- |",
      "| Nước | **Lỏng** |",
      "| Đá | Rắn |",
      "",
      "> Ghi nhớ: nước đóng băng ở 0°C.",
      "---",
      "Xong!",
    ].join("\n");
    const { container } = render(<Answer text={text} lang="vi" />);
    expect(screen.getByRole("table")).toBeTruthy();
    expect(screen.getAllByRole("columnheader").map((c) => c.textContent)).toEqual([
      "Chất",
      "Trạng thái",
    ]);
    expect(screen.getByText("Lỏng").tagName).toBe("STRONG");
    expect(container.querySelector("blockquote")?.textContent).toContain("0°C");
    expect(container.querySelector("hr")).toBeTruthy();
    expect(container.textContent).not.toContain("| ---");
  });

  it("keeps ordinary lines with a pipe as paragraphs", () => {
    const { container } = render(<Answer text={"a | b không phải bảng"} lang="vi" />);
    expect(container.querySelector("table")).toBeNull();
    expect(container.textContent).toContain("a | b");
  });
});
