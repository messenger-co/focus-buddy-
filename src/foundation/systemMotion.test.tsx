import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MotionOffer from "./MotionOffer";
import { readAppearance, resetAppearance, updateAppearance } from "./appearance";
import { answered, applyMotion, playsAnyway } from "./systemMotion";
import { prefersLessMotion } from "./useHashTarget";

/** A computer whose own setting asks for less movement, or does not. */
const computer = (less: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: less && query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }));
const offer = () => screen.queryByText(/đang tắt hiệu ứng chuyển động/);

beforeEach(() => {
  localStorage.clear();
  resetAppearance();
});
afterEach(() => {
  cleanup();
  resetAppearance();
  document.head.querySelectorAll("style[data-test]").forEach((node) => node.remove());
  vi.unstubAllGlobals();
});

describe("motion on a computer that has it switched off", () => {
  it("answers a style sheet's question the way a computer with motion would", () => {
    expect(answered("(prefers-reduced-motion: no-preference)")).toBe("(min-width: 0px)");
    expect(answered("(prefers-reduced-motion: reduce)")).toBe("(max-width: 0px)");
    expect(answered("(hover: hover) and (prefers-reduced-motion: no-preference)")).toBe("(hover: hover) and (min-width: 0px)");
    expect(answered("(max-width: 900px)")).toBe("(max-width: 900px)");
  });

  it("follows the computer until the student asks for motion here, and never overrules a student who wants less", () => {
    computer(true);
    expect(prefersLessMotion()).toBe(true);
    updateAppearance({ motion: "enhanced" });
    expect(prefersLessMotion()).toBe(false);
    expect(playsAnyway("enhanced")).toBe(true);
    updateAppearance({ motion: "off" });
    expect(prefersLessMotion()).toBe(true);
    computer(false);
    updateAppearance({ motion: "normal" });
    expect(prefersLessMotion()).toBe(false);
    expect(playsAnyway("enhanced")).toBe(false);
  });

  it("changes the style sheets only while it is asked to, and puts them back", () => {
    computer(true);
    const sheet = document.createElement("style");
    sheet.dataset.test = "";
    sheet.textContent = "@media (prefers-reduced-motion: no-preference) { p { color: red } }";
    document.head.append(sheet);
    const media = () => (sheet.sheet!.cssRules[0] as CSSMediaRule).media.mediaText;
    const own = media();
    applyMotion("enhanced");
    expect(media()).toBe("(min-width: 0px)");
    applyMotion("normal");
    expect(media()).toBe(own);
  });

  it("says once why the page stands still, and plays when asked", () => {
    computer(true);
    render(<MotionOffer />);
    expect(offer()).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Bật hiệu ứng" }));
    expect(readAppearance().motion).toBe("enhanced");
    expect(offer()).toBeNull();
  });

  it("does not ask again after “Để yên”, nor on a computer that plays animations", () => {
    computer(true);
    const { unmount } = render(<MotionOffer />);
    fireEvent.click(screen.getByRole("button", { name: "Để yên" }));
    expect(offer()).toBeNull();
    expect(readAppearance().motion).toBe("normal");
    unmount();
    render(<MotionOffer />);
    expect(offer()).toBeNull();
    cleanup();
    localStorage.clear();
    computer(false);
    render(<MotionOffer />);
    expect(offer()).toBeNull();
  });
});
