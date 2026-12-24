import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const kept = vi.hoisted(() => ({ sendPhoto: vi.fn(), takeBackCopy: vi.fn() }));
vi.mock("./photos", async (load) => ({ ...(await load<typeof import("./photos")>()), ...kept }));

import { GuestDoor } from "../account/guest";
import { AccountError } from "../account/server";
import type { JoinedClass, SentWork } from "../streak/server";
import { MyClasses } from "./classes";
import { copiesOf, type Copy } from "./photos";
import SendTo from "./SendTo";

const maths: JoinedClass = { id: "c-1", name: "8A", teacher: "Cô Hoa" };
const letters: JoinedClass = { id: "c-2", name: "8A", teacher: "" };
const copy: Copy = { id: "w-1", class: "c-1", name: "8A", teacher: "Cô Hoa" };
const sent = (more: Partial<SentWork> = {}): SentWork => ({ ...copy, title: "Bài", at: "2026-12-24T03:00:00Z", seen: false, thumb: null, ...more });
const open = (classes: readonly JoinedClass[] | null, copies: readonly Copy[] = [], known: SentWork[] | null = [], photo: string | null = "p-1") =>
  render(
    <MemoryRouter>
      <MyClasses value={classes}>
        <SendTo photo={photo} copies={copies} known={known} />
      </MyClasses>
    </MemoryRouter>,
  );
const buttons = () => screen.queryAllByRole("button").map((button) => button.textContent);

beforeEach(() => {
  kept.sendPhoto.mockReset().mockResolvedValue(undefined);
  kept.takeBackCopy.mockReset().mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("whom a photo of work goes to", () => {
  it("is nobody for a guest or a teacher, and a student without a class is shown the way to one", () => {
    const { container } = open(null);
    expect(container.textContent).toBe("");
    cleanup();
    open([]);
    expect(screen.getByRole("link", { name: "Nhập mã lớp ở Trang chủ" }).getAttribute("href")).toBe("/");
    expect(buttons()).toEqual([]);
  });

  it("is nobody for a guest either, who reads that it takes an account", () => {
    const signIn = vi.fn();
    render(
      <GuestDoor value={signIn}>
        <SendTo photo="p-1" copies={[]} known={null} />
      </GuestDoor>,
    );
    expect(buttons()).toEqual(["Đăng nhập"]);
    fireEvent.click(screen.getByRole("button"));
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("is not asked while the server has not answered, or has not got this part", () => {
    expect(open([maths], [], null).container.textContent).toBe("");
    cleanup();
    expect(open([], [], null).container.textContent).toBe("");
    cleanup();
    // What went out earlier is still said without a network.
    open([maths, letters], [copy], null);
    expect(buttons()).toEqual(["Thu hồi"]);
  });

  it("is one class for each press, named with its teacher; nothing leaves without one", async () => {
    open([maths, letters]);
    expect(buttons()).toEqual(["Gửi cho Cô Hoa, lớp 8A", "Gửi cho thầy cô, lớp 8A"]);
    expect(kept.sendPhoto).not.toHaveBeenCalled();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Gửi cho Cô Hoa, lớp 8A" })));
    expect(kept.sendPhoto.mock.calls).toEqual([["p-1", maths]]);
  });

  it("is told afterwards, says when the teacher has looked, and can be taken back", async () => {
    open([maths, letters], [copy], [sent()]);
    expect(screen.getByText("Đã gửi Cô Hoa, lớp 8A", { selector: "li span" })).toBeTruthy();
    // The other class of the same name still has its button.
    expect(buttons()).toEqual(["Thu hồi", "Gửi cho thầy cô, lớp 8A"]);
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Thu hồi" })));
    expect(kept.takeBackCopy).toHaveBeenCalledWith("w-1");
    cleanup();
    open([maths], [copy], [sent({ seen: true })]);
    expect(screen.getByText("Cô Hoa, lớp 8A đã xem")).toBeTruthy();
  });

  it("passes on what the server says", async () => {
    kept.sendPhoto.mockRejectedValue(new AccountError("Hôm nay em đã gửi 12 ảnh. Ngày mai gửi tiếp nhé."));
    open([maths]);
    await act(async () => void fireEvent.click(screen.getByRole("button")));
    expect(screen.getByRole("alert").textContent).toBe("Hôm nay em đã gửi 12 ảnh. Ngày mai gửi tiếp nhé.");
  });
});

describe("the copies of a photo", () => {
  it("are those the server still has; without an answer, those this device knows of", () => {
    expect(copiesOf([copy], null)).toEqual([copy]);
    expect(copiesOf([copy], [sent()])).toEqual([copy]);
    // Taken down by the teacher, or older than 60 days.
    expect(copiesOf([copy], [])).toEqual([]);
  });
});
