import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { useDialogFocus } from "./useDialogFocus";

function Harness({ withInitial = false }: { withInitial?: boolean }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLButtonElement>(null);
  useDialogFocus(dialog, { open, initial: withInitial ? done : undefined });
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <button type="button">Behind</button>
      {open && (
        <div ref={dialog} role="dialog" aria-modal="true" aria-label="Preview">
          <button type="button" onClick={() => setOpen(false)}>
            Close
          </button>
          <a href="#more">More</a>
          <button type="button" ref={done}>
            Done
          </button>
        </div>
      )}
    </>
  );
}

const tab = (shiftKey = false) =>
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Tab", shiftKey });

describe("useDialogFocus", () => {
  afterEach(cleanup);

  it("moves focus in, keeps Tab inside, and hands focus back to the opener", () => {
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Open" });
    opener.focus();
    fireEvent.click(opener);

    const close = screen.getByRole("button", { name: "Close" });
    const done = screen.getByRole("button", { name: "Done" });
    expect(document.activeElement).toBe(close);

    // Shift+Tab on the first control wraps to the last; Tab on the last wraps to the first.
    tab(true);
    expect(document.activeElement).toBe(done);
    tab();
    expect(document.activeElement).toBe(close);

    // Focus that strayed outside (e.g. after a click on the page behind) is pulled back in.
    screen.getByRole("button", { name: "Behind" }).focus();
    tab();
    expect(document.activeElement).toBe(close);

    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("starts on the requested control when one is given", () => {
    render(<Harness withInitial />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Done" }));
  });
});
