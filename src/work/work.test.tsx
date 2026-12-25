import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const kept = vi.hoisted(() => ({ sendPhoto: vi.fn(), takeBackCopy: vi.fn(), addPhoto: vi.fn() }));
vi.mock("./photos", async (load) => ({ ...(await load<typeof import("./photos")>()), ...kept }));

import { GuestDoor } from "../account/guest";
import { AccountError } from "../account/server";
import type { JoinedClass, SentWork } from "../streak/server";
import { MyClasses } from "./classes";
import { copiesOf, type Copy } from "./photos";
import SendTo from "./SendTo";
import SessionDone from "./SessionDone";
import TakePhoto from "./TakePhoto";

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
  kept.addPhoto.mockReset().mockResolvedValue("p-9");
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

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

describe("the button into the gallery", () => {
  const stop = vi.fn();
  const camera = vi.fn();
  /** A computer with a mouse, and what is plugged into it. */
  const computer = async (...devices: string[]) => {
    stop.mockReset();
    camera.mockReset().mockResolvedValue({ getTracks: () => [{ stop }] });
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("hover: hover"), addEventListener: () => {}, removeEventListener: () => {} }));
    vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { mediaDevices: { enumerateDevices: async () => devices.map((kind) => ({ kind })), getUserMedia: camera } }));
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: () => {} } as never);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(new Blob(["trang giấy"], { type: "image/jpeg" })));
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:trang", revokeObjectURL: () => {} }));
  };
  const button = (name: string | RegExp) => screen.getByRole("button", { name });
  const press = (name: string | RegExp) => act(async () => void fireEvent.click(button(name)));
  const file = () => screen.getByLabelText("Ảnh bài làm", { selector: "input" }) as HTMLInputElement;

  it("takes a photo from the files, or from the camera of a phone", async () => {
    render(<TakePhoto title="Ba ý chính" />);
    expect(file().getAttribute("capture")).toBe("environment");
    const opened = vi.spyOn(file(), "click");
    await press("Thêm vào bộ sưu tập");
    expect(opened).toHaveBeenCalledTimes(1);
    const picture = new File(["x"], "trang.jpg", { type: "image/jpeg" });
    await act(async () => void fireEvent.change(file(), { target: { files: [picture] } }));
    expect(kept.addPhoto).toHaveBeenCalledWith(picture, "Ba ý chính");
    expect(screen.getByRole("status").textContent).toBe("Đã thêm vào bộ sưu tập.");
  });

  it("shows the picture of a computer's camera, counts to three while both hands hold the page, and lets it be taken again", async () => {
    await computer("audioinput", "videoinput");
    render(<TakePhoto title="Ba ý chính" />);
    await act(async () => {});
    await press("Thêm vào bộ sưu tập");
    expect(screen.getByRole("dialog", { name: "Chụp trang giấy" })).toBeTruthy();
    expect(camera).toHaveBeenCalledTimes(1);
    vi.useFakeTimers();
    const shoot = async () => {
      await press("Chụp sau 3 giây");
      expect((button("Giữ yên…") as HTMLButtonElement).disabled).toBe(true);
      for (let i = 0; i < 3; i++) await act(async () => void vi.advanceTimersByTime(1000));
      expect(screen.getByAltText("Ảnh vừa chụp")).toBeTruthy();
    };
    await shoot();
    await press("Chụp lại");
    expect(kept.addPhoto).not.toHaveBeenCalled();
    await shoot();
    vi.useRealTimers();
    await act(async () => void fireEvent.click(screen.getAllByRole("button", { name: "Thêm vào bộ sưu tập" }).at(-1)!));
    expect(kept.addPhoto).toHaveBeenCalledWith(expect.any(Blob), "Ba ý chính");
    expect(screen.queryByRole("dialog")).toBeNull();
    // The light beside the camera goes out.
    expect(stop).toHaveBeenCalled();
  });

  it("offers a file when the camera is refused, and does not ask for a camera that is not there", async () => {
    await computer("videoinput");
    camera.mockRejectedValue(new DOMException("no", "NotAllowedError"));
    const view = render(<TakePhoto title="Ba ý chính" />);
    await act(async () => {});
    await press("Thêm vào bộ sưu tập");
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("chưa cho dùng camera"));
    const opened = vi.spyOn(file(), "click");
    await press("Chọn ảnh có sẵn");
    expect(opened).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    view.unmount();
    await computer("audioinput");
    render(<TakePhoto title="Ba ý chính" />);
    await act(async () => {});
    await press("Thêm vào bộ sưu tập");
    expect(camera).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes the camera alone on Escape, not the answer under it", async () => {
    await computer("videoinput");
    const close = vi.fn();
    render(
      <MemoryRouter>
        <SessionDone ended={{ title: "Dọn tủ sách", counted: true }} close={close} />
      </MemoryRouter>,
    );
    await act(async () => {});
    await press(/^Thêm vào bộ sưu tập/);
    expect(screen.getAllByRole("dialog")).toHaveLength(2);
    await act(async () => void fireEvent.keyDown(document.body, { key: "Escape" }));
    expect(close).not.toHaveBeenCalled();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    await act(async () => void (await new Promise((done) => setTimeout(done, 5))));
    await act(async () => void fireEvent.keyDown(document.body, { key: "Escape" }));
    expect(close).toHaveBeenCalledTimes(1);
  });
});
