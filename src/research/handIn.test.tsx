import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it } from "vitest";
import ProgressReflection from "./ProgressReflection";
import ResearchPage from "./ResearchPage";

beforeEach(() => localStorage.clear());
afterEach(cleanup);
const NAME = "Mã QR cho thầy cô quét";

it("leads from the head of both pages to the code, through joining, and never to the teacher's scanner", () => {
  render(
    <MemoryRouter initialEntries={["/hanh-trinh"]}>
      <ProgressReflection now={Date.now()} clock={[]} />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: NAME }).getAttribute("href")).toBe("/nghien-cuu#nop-ma-qr");
  cleanup();
  render(
    <MemoryRouter initialEntries={["/nghien-cuu"]}>
      <ResearchPage />
    </MemoryRouter>,
  );
  expect(document.querySelector('a[href*="gop-ma-qr"]')).toBeNull();
  fireEvent.click(screen.getByRole("link", { name: NAME }));
  fireEvent.click(screen.getByRole("link", { name: "Tham gia nghiên cứu" }));
  for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
  fireEvent.click(screen.getByRole("button", { name: "Tham gia nghiên cứu" }));
  // Joined, and straight back to what was asked for.
  expect(screen.getByRole("heading", { name: "Đưa mã này cho thầy cô quét" })).toBeTruthy();
});
