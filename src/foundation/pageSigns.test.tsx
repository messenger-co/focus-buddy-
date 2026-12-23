import { useRef, type ReactNode } from "react";
import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { bringsPieces, usePageSigns } from "./pageSigns";

function Frame({ children }: { children?: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  usePageSigns(root);
  return (
    <div ref={root} className="app" data-testid="app">
      {children}
    </div>
  );
}

describe("what the frame knows about the page", () => {
  it("is written on the root as pieces come and go", async () => {
    const { getByTestId, rerender } = render(<Frame />);
    const app = getByTestId("app");
    expect(app.hasAttribute("data-modal")).toBe(false);
    await act(async () => rerender(<Frame><div className="ui-page" data-tone="family"><div role="dialog" aria-modal="true" /></div></Frame>));
    expect(app.hasAttribute("data-modal")).toBe(true);
    expect(app.getAttribute("data-wash")).toBe("family");
    await act(async () => rerender(<Frame><div className="us-stage" data-phase="ride" /></Frame>));
    expect(app.hasAttribute("data-modal")).toBe(false);
    expect(app.hasAttribute("data-wash")).toBe(false);
    expect(app.hasAttribute("data-alone")).toBe(true);
    expect(document.documentElement.hasAttribute("data-ride")).toBe(true);
    await act(async () => rerender(<Frame><div className="us-stage" data-phase="end" /></Frame>));
    expect(document.documentElement.hasAttribute("data-ride")).toBe(false);
  });

  it("does not mistake a counting number for a new piece", () => {
    const records = (node: Node) => [{ addedNodes: { length: 1, 0: node }, removedNodes: { length: 0 } }] as unknown as MutationRecord[];
    expect(bringsPieces(records(document.createTextNode("12")))).toBe(false);
    expect(bringsPieces(records(document.createElement("li")))).toBe(true);
  });
});
