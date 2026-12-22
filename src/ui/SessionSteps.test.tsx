import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import SessionSteps from "./SessionSteps";

afterEach(cleanup);

describe("how a session goes", () => {
  it("shows five steps, one at a time, by press or arrow key", () => {
    render(<SessionSteps />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(5);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("tab", { name: "Cất điện thoại" }));
    expect(screen.getByRole("tabpanel").textContent).toContain("úp điện thoại xuống");
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "20 phút trên giấy" }).getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "20 phút trên giấy" }));
    // Going left from the first step comes round to the last.
    fireEvent.click(tabs[0]);
    fireEvent.keyDown(screen.getByRole("tablist"), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Nhận phản hồi" }).getAttribute("aria-selected")).toBe("true");
  });
});
