import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useReducedMotionConfig } from "motion/react";
import MotionScope from "./MotionScope";
import { readAppearance, resetAppearance, updateAppearance } from "./appearance";
import { answered, applyMotion, playsAnyway } from "./systemMotion";
import { prefersLessMotion } from "./useHashTarget";

/** A computer whose own setting asks for less movement, or does not. */
const computer = (less: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: less && query.includes("reduce"), media: query, addEventListener() {}, removeEventListener() {} }));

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

  it("moves by default, and stands still only for a student who chose less", () => {
    computer(true);
    expect(readAppearance().motion).toBe("normal");
    expect(prefersLessMotion()).toBe(false);
    expect(playsAnyway("normal")).toBe(true);
    for (const less of ["minimal", "off"] as const) {
      updateAppearance({ motion: less });
      expect(prefersLessMotion()).toBe(true);
      expect(playsAnyway(less)).toBe(false);
    }
    computer(false);
    updateAppearance({ motion: "normal" });
    expect(prefersLessMotion()).toBe(false);
    expect(playsAnyway("normal")).toBe(false);
  });

  it("changes the style sheets only while it is asked to, and puts them back", () => {
    computer(true);
    const sheet = document.createElement("style");
    sheet.dataset.test = "";
    sheet.textContent = "@media (prefers-reduced-motion: no-preference) { p { color: red } }";
    document.head.append(sheet);
    const media = () => (sheet.sheet!.cssRules[0] as CSSMediaRule).media.mediaText;
    const own = media();
    applyMotion("normal");
    expect(media()).toBe("(min-width: 0px)");
    applyMotion("minimal");
    expect(media()).toBe(own);
  });

  it("lets the motion library move too, unless the student chose less", async () => {
    computer(true);
    const Buddy = () => <p>{useReducedMotionConfig() ? "still" : "moves"}</p>;
    const { rerender } = render(<MotionScope choice="normal"><Buddy /></MotionScope>);
    expect(screen.getByText("moves")).toBeTruthy();
    rerender(<MotionScope choice="minimal"><Buddy /></MotionScope>);
    expect(screen.getByText("still")).toBeTruthy();
    // The library loads its moves on demand; the test must not end before they are here.
    await act(() => vi.dynamicImportSettled());
  });
});
