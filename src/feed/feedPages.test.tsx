import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyResearch } from "../research/store";
import BedtimeNudge from "./BedtimeNudge";
import { BEDTIME_KEY } from "./bedtime";
import { FEED_SEEN_KEY } from "./feed";
import FiniteFeed from "./FiniteFeed";
import LetterPage from "./LetterPage";
import { LETTER_KEY } from "./letter";
import { URGE_KEY, URGE_PROMPTS } from "./urge";
import UrgeSOS from "./UrgeSOS";

const NOW = Date.parse("2026-12-21T03:00:00.000Z");

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("feed that ends, on the home page", () => {
  const show = () =>
    render(
      <MemoryRouter>
        <FiniteFeed data={emptyResearch()} now={NOW} />
      </MemoryRouter>,
    );

  it("moves card by card to a last card, then folds for the rest of the day", () => {
    show();
    expect(screen.getByText("Thẻ 1/5")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Thẻ trước" })).toHaveProperty("disabled", true);
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole("button", { name: "Thẻ tiếp" }));
    expect(screen.getByText("Hết")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Hết bảng tin hôm nay" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Thẻ tiếp" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("link", { name: "Vẫn muốn lướt? Thử 90 giây" }).getAttribute("href")).toBe(
      "/con-them-90-giay",
    );
    expect(localStorage.getItem(FEED_SEEN_KEY)).toBe("2026-12-21");

    cleanup();
    show();
    expect(screen.getByText("Em đã đọc hết 5 thẻ hôm nay. Thẻ mới có vào ngày mai.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Đọc lại 5 thẻ" }));
    expect(screen.getByText("Thẻ 1/5")).toBeTruthy();
  });

  it("follows the arrow keys on the card track", () => {
    show();
    const track = screen.getByRole("list", { name: /Bảng tin hôm nay/ });
    fireEvent.keyDown(track, { key: "ArrowRight" });
    fireEvent.keyDown(track, { key: "ArrowRight" });
    expect(screen.getByText("Thẻ 3/5")).toBeTruthy();
    fireEvent.keyDown(track, { key: "ArrowLeft" });
    expect(screen.getByText("Thẻ 2/5")).toBeTruthy();
  });
});

describe("90 seconds with an urge", () => {
  const show = () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    vi.setSystemTime(NOW);
    render(
      <MemoryRouter>
        <UrgeSOS />
      </MemoryRouter>,
    );
  };
  const rate = (level: number) => fireEvent.change(screen.getByRole("slider"), { target: { value: String(level) } });
  const wait = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });

  it("rates, waits the 90 seconds, rates again and keeps the result on this device", () => {
    show();
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Chưa chọn");
    // Nothing is assumed: without a level the student is asked for one.
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 90 giây" }));
    expect(screen.getByRole("alert").textContent).toMatch(/chọn mức trước/);
    expect(document.activeElement).toBe(screen.getByRole("slider"));
    rate(7);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("7 trên 10");
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 90 giây" }));
    expect(screen.getByText(URGE_PROMPTS[0])).toBeTruthy();
    expect(screen.queryByRole("slider")).toBeNull();

    wait(31_000);
    expect(screen.getByText(URGE_PROMPTS[2])).toBeTruthy();
    expect(screen.getByRole("timer", { name: "Còn 59 giây" })).toBeTruthy();
    wait(60_000);
    expect(screen.getByRole("heading", { name: /Đủ 90 giây rồi/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(screen.getByRole("alert")).toBeTruthy();
    rate(4);
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(screen.getByRole("heading", { name: "Cơn muốn lướt nhẹ đi 3 bậc" })).toBeTruthy();
    expect(screen.getByText("Theo em tự chấm: từ 7 xuống 4.")).toBeTruthy();
    expect(screen.getByText("Em đã làm 1 lần. Có 1 lần em chấm cơn muốn lướt nhẹ đi sau đó.")).toBeTruthy();

    const entry = { at: new Date(NOW + 91_000).toISOString(), what: null, before: 7, after: 4, seconds: 90 };
    expect(JSON.parse(localStorage.getItem(URGE_KEY)!)).toEqual([entry]);
    fireEvent.click(screen.getByRole("button", { name: "Video ngắn" }));
    expect(JSON.parse(localStorage.getItem(URGE_KEY)!)).toEqual([{ ...entry, what: "video" }]);

    fireEvent.click(screen.getByRole("button", { name: "Xoá các lần đã lưu" }));
    fireEvent.click(screen.getByRole("button", { name: "Xoá" }));
    expect(screen.queryByText(/Em đã làm 1 lần/)).toBeNull();
    expect(localStorage.getItem(URGE_KEY)).toBeNull();
  });

  it("records how long the student stayed when stopped early, by button or Escape", () => {
    show();
    rate(5);
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 90 giây" }));
    wait(20_000);
    fireEvent.click(screen.getByRole("button", { name: "Dừng sớm" }));
    expect(screen.getByRole("heading", { name: /Em đã ở lại 20 giây/ })).toBeTruthy();
    rate(5);
    fireEvent.click(screen.getByRole("button", { name: "Xong" }));
    expect(screen.getByRole("heading", { name: "Cơn muốn lướt vẫn như cũ" })).toBeTruthy();
    expect(screen.getByText("dừng ở giây 20")).toBeTruthy();
    expect(screen.getByText("giữ ở 5")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Làm lại 90 giây" }));
    rate(3);
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu 90 giây" }));
    wait(8_000);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("heading", { name: /Em đã ở lại 8 giây/ })).toBeTruthy();
  });
});

describe("letter to the student's own self", () => {
  const show = () =>
    render(
      <MemoryRouter>
        <LetterPage />
      </MemoryRouter>,
    );
  const field = () => screen.getByRole("textbox", { name: "Gửi mình của 7 tuần sau," }) as HTMLTextAreaElement;
  const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

  it("seals the letter out of sight, opens it on request and sets the figures side by side", () => {
    show();
    // An empty sheet is not sealed: the student is asked for a few lines.
    press("Niêm phong thư");
    expect(screen.getByRole("alert").textContent).toBe("Em viết vài dòng trước nhé.");
    expect(document.activeElement).toBe(field());

    press("Sau 7 tuần, mình mong…");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(field().value).toBe("Sau 7 tuần, mình mong ");
    expect(screen.queryByRole("button", { name: "Sau 7 tuần, mình mong…" })).toBeNull();
    press("Dạo này mình hay mở…");
    expect(field().value).toBe("Sau 7 tuần, mình mong\n\nDạo này mình hay mở ");
    fireEvent.change(field(), { target: { value: "Mình mong đọc hết một cuốn sách." } });
    press("Niêm phong thư");

    expect(screen.getByRole("heading", { name: "Thư đã niêm phong" })).toBe(document.activeElement);
    expect(screen.queryByRole("textbox")).toBeNull();
    // The words slide into the envelope: for the eye only, never for a screen reader.
    expect(screen.getByText(/Mình mong đọc hết một cuốn sách/).closest("[aria-hidden]")).toBeTruthy();
    expect(document.querySelector(".lt-count")!.textContent).toMatch(/^Còn 49 ngày Mở vào /);
    expect(screen.getByText("Đã qua 0 trên 49 ngày.")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Chặng đường đến ngày mở thư" }).getAttribute("aria-valuenow")).toBe("0");
    expect(JSON.parse(localStorage.getItem(LETTER_KEY)!)).toHaveLength(1);

    const envelope = screen.getByRole("button", { name: "Lật phong thư" });
    fireEvent.click(envelope);
    expect(envelope.getAttribute("aria-pressed")).toBe("true");

    press("Mở sớm");
    press("Mở bây giờ");
    expect(screen.getByText(/Mình mong đọc hết một cuốn sách/).closest("[aria-hidden]")).toBeNull();
    expect(screen.getByRole("table", { name: "Khi viết thư và hôm nay" })).toBeTruthy();

    press("Viết thư mới cho 7 tuần tới");
    expect(field().value).toBe("");
    press("Đọc lại thư vừa mở");
    expect(screen.getByText(/Mình mong đọc hết một cuốn sách/)).toBeTruthy();
  });

  it("does not show a sealed letter after a reload, and opens it when the 49 days are over", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    const first = show();
    fireEvent.change(field(), { target: { value: "Thư hẹn ngày" } });
    press("Niêm phong thư");
    first.unmount();

    const second = show();
    expect(screen.queryByText(/Thư hẹn ngày/)).toBeNull();
    second.unmount();

    vi.setSystemTime(NOW + 49 * 86_400_000);
    show();
    expect(screen.getByRole("heading", { name: "Đã đến ngày mở thư" })).toBeTruthy();
    expect(
      screen.getByText("Đã qua 49 trên 49 ngày. Từ hôm viết thư, em chưa làm phiên 20 phút tập trung vàng nào."),
    ).toBeTruthy();
    press("Mở phong thư");
    expect(screen.getByText("Thư hẹn ngày")).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(LETTER_KEY)!)[0].openedAt).toBe(new Date(NOW + 49 * 86_400_000).toISOString());
  });

  it("can drop a sealed letter after asking", () => {
    show();
    fireEvent.change(field(), { target: { value: "Thư thử" } });
    press("Niêm phong thư");
    press("Bỏ thư này");
    press("Giữ thư");
    expect(screen.getByRole("heading", { name: "Thư đã niêm phong" })).toBeTruthy();
    press("Bỏ thư này");
    press("Bỏ thư");
    expect(field()).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(LETTER_KEY)!)).toEqual([]);
  });
});

describe("bedtime reminder", () => {
  const vn = (iso: string) => Date.parse(iso + "+07:00");

  it("quotes the family rule once a night, and only outside a running session", () => {
    const night = vn("2026-12-21T22:30:00");
    const { rerender } = render(<BedtimeNudge now={vn("2026-12-21T20:00:00")} hidden={false} />);
    expect(screen.queryByRole("complementary", { name: "Nhắc giờ đi ngủ" })).toBeNull();

    rerender(<BedtimeNudge now={night} hidden={true} />);
    expect(screen.queryByRole("complementary", { name: "Nhắc giờ đi ngủ" })).toBeNull();

    rerender(<BedtimeNudge now={night} hidden={false} />);
    expect(screen.getByText(/Đã 22:30\. Quy tắc gia đình số của đề tài: “Không sử dụng thiết bị điện tử trước giờ đi ngủ\.”/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Đã hiểu" }));
    expect(screen.queryByRole("complementary", { name: "Nhắc giờ đi ngủ" })).toBeNull();
    expect(localStorage.getItem(BEDTIME_KEY)).toBe("2026-12-21");

    rerender(<BedtimeNudge now={vn("2026-12-22T01:00:00")} hidden={false} />);
    expect(screen.queryByRole("complementary", { name: "Nhắc giờ đi ngủ" })).toBeNull();
    rerender(<BedtimeNudge now={vn("2026-12-22T22:05:00")} hidden={false} />);
    expect(screen.getByRole("complementary", { name: "Nhắc giờ đi ngủ" })).toBeTruthy();
  });
});
