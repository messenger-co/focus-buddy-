import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { HashRouter, MemoryRouter } from "react-router-dom";
import { updateAppearance } from "./foundation/appearance";
import App from "./App";
import { BETA_IDS, BETA_KEY } from "./foundation/beta";
import { fetchPage, GamifiedHome, MissionsPage, ProgressExtras, SettingsPanel } from "./pages";
import { createDemoProgress, DEMO_STORAGE_KEY } from "./state";
import { setFullView } from "./focus3/fullView";

// A page that is fetched only when it opens takes longer than a second on a busy computer.
configure({ asyncUtilTimeout: 5000 });

const mount = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
const saved = () => JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || "{}");
/** Turns every beta feature on, as Settings › BETA FEATURES, NOT FOR DEPLOYMENT would. */
const enableBeta = () =>
  localStorage.setItem(
    BETA_KEY,
    JSON.stringify(Object.fromEntries(BETA_IDS.map((id) => [id, true]))),
  );
const BETA = "Tính năng beta";
/** Every page link in the main navigation, menus included. */
const navHrefs = () => {
  const nav = within(screen.getByRole("navigation", { name: "Điều hướng chính" }));
  const hrefs = nav.getAllByRole("link").map((link) => link.getAttribute("href"));
  for (const toggle of nav.getAllByRole("button")) {
    fireEvent.click(toggle);
    const menu = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    hrefs.push(...within(menu).getAllByRole("link").map((link) => link.getAttribute("href")));
  }
  return hrefs.sort();
};
const RESEARCH_PAGES = [
  "/",
  "/tap-trung-vang",
  "/popcorn-detox",
  "/thu-thach",
  "/ba-nha-dong-hanh",
  "/mot-dem-lam-bang-tin",
  "/nghien-cuu",
  "/gioi-thieu-du-an",
  "/hanh-trinh",
  "/bang-xep-hang",
  "/thao-luan",
];
/** Opens the main-navigation menu that holds a page and returns its link. */
const navLink = (group: string, name: string) => {
  const nav = within(screen.getByRole("navigation", { name: "Điều hướng chính" }));
  const toggle = nav.getByRole("button", { name: group });
  if (toggle.getAttribute("aria-expanded") !== "true") fireEvent.click(toggle);
  return nav.getByRole("link", { name });
};

// Pages are downloads of their own; the ones used here have arrived.
beforeAll(async () => {
  await Promise.all([
    fetchPage("/"),
    fetchPage("/hanh-trinh"),
    fetchPage("/tap-trung-vang"),
    fetchPage("/popcorn-detox"),
    ...[GamifiedHome, MissionsPage, ProgressExtras, SettingsPanel].map((page) => page.fetch()),
  ]);
});
beforeEach(() => {
  localStorage.clear();
  // Replies arrive whole and pages change at once for a student who chose less movement.
  updateAppearance({ motion: "minimal" });
  window.history.replaceState({}, "", "/");
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: true,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Trải nghiệm dùng thử bằng tiếng Việt", () => {
  it("tells the frame about the page also when both open at once, as for somebody who is signed in", async () => {
    mount("/popcorn-detox");
    const page = await waitFor(() => document.querySelector(".ui-page[data-tone]") ?? Promise.reject(new Error("no page yet")));
    await waitFor(() => expect(document.querySelector(".app")!.getAttribute("data-wash")).toBe(page.getAttribute("data-tone")));
  });

  it("giữ mọi trang trong điều hướng chính, mỗi trang đúng một lần", () => {
    mount("/");
    // By default only the pages the research needs are in the navigation.
    expect(navHrefs()).toEqual([...RESEARCH_PAGES].sort());
    // The home page has one main button: the 20-minute countdown.
    expect(screen.getByRole("link", { name: "Bắt đầu 20 phút" }).getAttribute("href")).toBe("/tap-trung-vang");
    cleanup();
    // With every beta feature on, their pages appear once, in the beta menu.
    enableBeta();
    mount("/");
    expect(navHrefs()).toEqual(
      [
        ...RESEARCH_PAGES,
        "/tap-trung",
        "/nhiem-vu",
        "/tro-choi",
        "/am-nhac",
        "/ban-dong-hanh",
        "/the-gioi-3d",
        "/giao-dien",
      ].sort(),
    );
  });

  it("mở trang chủ theo đề tài với khảo sát và bốn giải pháp", () => {
    mount("/");
    expect(screen.getByRole("heading", { name: "Chào bạn!" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Hành trình của em qua bốn giải pháp" }),
    ).toBeTruthy();
    const page = within(document.querySelector("main")!);
    const hrefs = [
      /^Phiếu khảo sát trước và sau 7 tuần/,
      /^Popcorn Brain Detox/,
      /^Bộ chỉ số và Dấu chân số/,
      /^20 phút tập trung vàng/,
      /^Ba nhà đồng hành/,
      /^Đang muốn lướt điện thoại\?/,
      /^Kết quả nghiên cứu và hình ảnh ở trường/,
    ].map((name) => page.getByRole("link", { name }).getAttribute("href"));
    expect(hrefs).toEqual([
      "/nghien-cuu#khao-sat",
      "/popcorn-detox",
      "/nghien-cuu",
      "/tap-trung-vang",
      "/ba-nha-dong-hanh",
      "/con-them-90-giay",
      "/gioi-thieu-du-an#ket-qua",
    ]);
    // The phone on the desk can be picked up and laid down again.
    const phone = page.getByRole("button", { name: /điện thoại (lên|xuống)$/ });
    const before = phone.textContent;
    fireEvent.click(phone);
    expect(phone.textContent).not.toBe(before);
    fireEvent.click(phone);
    expect(phone.textContent).toBe(before);
    // The gamified home (points, mood check-in) is a beta feature.
    expect(screen.queryByRole("button", { name: /Rất vui/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Bắt đầu tập trung" })).toBeNull();
  });

  it("giữ tính năng beta tắt sẵn và bật lại trong Cài đặt", async () => {
    mount("/tro-choi");
    expect(
      screen.getByRole("heading", { name: "“Trò chơi tập trung” là tính năng thử nghiệm" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mở cài đặt" }));
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("region", { name: "BETA FEATURES, NOT FOR DEPLOYMENT" }),
    ).toBeTruthy();
    const games = within(dialog).getByRole("switch", { name: /Trò chơi tập trung/ });
    expect((games as HTMLInputElement).checked).toBe(false);
    fireEvent.click(games);
    expect(JSON.parse(localStorage.getItem(BETA_KEY)!).games).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      await screen.findByRole("heading", { name: "Trò chơi tập trung" }, { timeout: 5000 }),
    ).toBeTruthy();
    expect(navLink(BETA, "Trò chơi tập trung").getAttribute("href")).toBe("/tro-choi");
  });

  it("chỉ giữ việc lập kế hoạch trong Chatbot khi chế độ gia sư đang tắt", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Trò chuyện cùng bạn" }));
    const dialog = screen.getByRole("dialog", { name: "Hỏi trợ lý" });
    // The chat code loads on demand, so wait for it before checking its controls.
    expect(await within(dialog).findByText(/Cứu trợ tập trung: trợ lý giúp em lập kế hoạch/)).toBeTruthy();
    expect(within(dialog).queryByRole("combobox")).toBeNull();
    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "Tin nhắn cho bạn đồng hành" }),
      { target: { value: "Mình hơi mệt" } },
    );
    await act(async () =>
      fireEvent.click(within(dialog).getByRole("button", { name: "Gửi tin nhắn" })),
    );
    expect(within(dialog).getByText(/5 phút chọn chủ đề/)).toBeTruthy();
  });

  it("mở không cần dịch vụ, điểm danh và lưu bạn đồng hành", async () => {
    enableBeta();
    mount();
    expect(screen.getByRole("heading", { name: "Chào bạn!" })).toBeTruthy();
    expect(screen.getByText("Lưu trên thiết bị")).toBeTruthy();
    await screen.findByRole(
      "img",
      { name: /Cáo Mây đang đồng hành/ },
      { timeout: 5000 },
    );
    fireEvent.click(screen.getByRole("button", { name: /Rất vui/ }));
    await waitFor(() => expect(saved().profile.total_xp).toBe(10));
    expect(
      (screen.getByRole("button", { name: /Rất vui/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    fireEvent.click(navLink(BETA, "Bạn đồng hành"));
    fireEvent.click(
      await screen.findByRole("button", { name: /Mèo Mít/ }, { timeout: 6000 }),
    );
    await waitFor(() => expect(saved().profile.companion).toBe("cat"));
    fireEvent.click(screen.getByRole("tab", { name: "Phong cách" }));
    fireEvent.click(screen.getByRole("button", { name: "Tím hoa cà" }));
    await waitFor(() => expect(saved().profile.color).toBe("lavender"));
    fireEvent.click(screen.getByRole("button", { name: "Nghỉ ngơi một chút" }));
    expect(
      screen.getByRole("img", { name: "Mèo Mít đang nghỉ ngơi" }),
    ).toBeTruthy();
  }, 15_000);

  it("chuyển dấu trang Đảo Xanh về kệ trò chơi và giữ tiến trình khác", async () => {
    localStorage.setItem(
      "focus-buddy-level-v1/hang-bang/2",
      '{"count":2,"seconds":19}',
    );
    enableBeta();
    window.history.replaceState({}, "", "/focus-buddy-/#/tro-choi/dao-xanh");
    render(
      <HashRouter>
        <App />
      </HashRouter>,
    );
    await screen.findByRole(
      "heading",
      { name: "Trò chơi tập trung" },
      { timeout: 5000 },
    );
    expect(window.location.hash).toBe("#/tro-choi");
    expect(
      screen.queryByRole("link", { name: /sinh tồn|đảo xanh|survival/i }),
    ).toBeNull();
    expect(screen.getByRole("heading", { name: "Buddy Runner" })).toBeTruthy();
    expect(localStorage.getItem("focus-buddy-level-v1/hang-bang/2")).toBe(
      '{"count":2,"seconds":19}',
    );
  });

  it("chấm bài qua giao diện và chỉ nhận thưởng lần đầu", async () => {
    enableBeta();
    mount("/nhiem-vu");
    fireEvent.click(
      screen.getByRole("button", { name: /^Khám phá quy luật/ }),
    );
    let dialog = screen.getByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Đáp án C: 16" }),
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Kiểm tra câu trả lời" }),
    );
    await waitFor(() => expect(saved().profile.total_xp).toBe(30));
    expect(await within(dialog).findByText("Đúng rồi! +30 điểm")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Hoàn tất" }));
    fireEvent.click(
      screen.getByRole("button", { name: /^Khám phá quy luật/ }),
    );
    dialog = screen.getByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Đáp án C: 16" }),
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Kiểm tra câu trả lời" }),
    );
    expect(
      await within(dialog).findByText(
        "Đúng rồi! Bạn đã nhận điểm cho bài này.",
      ),
    ).toBeTruthy();
    expect(saved().profile.total_xp).toBe(30);
  });

  it("bắt đầu ở Tổng quan với thời lượng và mục tiêu đã chọn", async () => {
    localStorage.setItem(
      "focus-buddy-focus-studio-v1",
      JSON.stringify({
        mode: "custom",
        custom: 7,
        breakMinutes: 3,
        goal: "Đọc về sao",
      }),
    );
    enableBeta();
    mount();
    expect(screen.getByRole("heading", { name: "Đọc về sao" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Bắt đầu tập trung" }));
    await waitFor(() =>
      expect(saved().focus_sessions?.[0]).toMatchObject({
        mode: "custom",
        minutes: 7,
        break_minutes: 3,
        goal: "Đọc về sao",
      }),
    );
  });

  it("cộng phút học thực tế của đồng hồ đếm ngược và bấm giờ vào biểu đồ tuần", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const now = Date.parse("2026-11-20T08:00:00Z");
    vi.setSystemTime(now);
    const data = createDemoProgress();
    const end = new Date(now).toISOString();
    data.focus_sessions = (
      [
        ["custom", 7],
        ["stopwatch", 11],
      ] as const
    ).map(([mode, minutes]) => ({
      id: mode,
      mode,
      minutes,
      status: "completed",
      started_at: new Date(now - minutes * 60_000).toISOString(),
      completed_at: end,
      ends_at: end,
    }));
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
    enableBeta();
    mount("/hanh-trinh");
    expect(screen.getByRole("img", { name: /18 phút/ })).toBeTruthy();
  });

  it("khôi phục đồng hồ sau tải lại và hoàn thành đúng 20 phút", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const start = Date.parse("2026-11-17T10:00:00Z");
    vi.setSystemTime(start);
    enableBeta();
    let app = mount("/tap-trung");
    // The focus page loads on demand.
    fireEvent.click(
      await screen.findByRole("button", { name: /^Bắt đầu \d+ phút$/ }, { timeout: 5000 }),
    );
    await waitFor(() => expect(saved().focus_sessions).toHaveLength(1));
    await screen.findByRole("img", { name: "Cáo Mây cùng bạn tập trung" });
    app.unmount();
    vi.setSystemTime(start + 5 * 60_000);
    app = mount("/tap-trung");
    expect(screen.getByRole("timer").textContent).toBe("15:00");
    expect(saved().profile.total_xp).toBe(0);
    app.unmount();
    vi.setSystemTime(start + 20 * 60_000);
    app = mount("/tap-trung");
    await waitFor(() => expect(saved().profile.total_xp).toBe(50));
    expect(saved().focus_sessions[0].status).toBe("completed");
    app.unmount();
    mount("/tap-trung");
    expect(saved().profile.total_xp).toBe(50);
  });

  it.each([
    ["tính phiên đã đủ 20 phút khi điện thoại ngủ tới quá giờ, dù mở lại thì hết toàn màn hình", 21, "completed"],
    ["không tính phiên thoát toàn màn hình giữa chừng", 9, "cancelled"],
  ])("%s", async (_, minute, status) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const start = Date.parse("2026-11-17T10:00:00Z");
    vi.setSystemTime(start);
    enableBeta();
    const app = mount("/tap-trung");
    fireEvent.click(await screen.findByRole("button", { name: /^Bắt đầu \d+ phút$/ }, { timeout: 5000 }));
    await waitFor(() => expect(saved().focus_sessions).toHaveLength(1));
    app.unmount();
    const progress = saved();
    progress.focus_sessions[0].full = true;
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(progress));
    setFullView(true);
    mount("/");
    // Asleep, the page does not see the time go by; it wakes up out of full screen.
    vi.setSystemTime(start + minute * 60_000);
    act(() => setFullView(false));
    await waitFor(() => expect(saved().focus_sessions[0].status).toBe(status), { timeout: 3000 });
  });

  it("bỏ bảng xếp hạng và ghi rõ câu trả lời soạn sẵn", async () => {
    enableBeta();
    mount();
    expect(
      screen.queryByRole("link", { name: "Cùng nhau tiến bộ" }),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: "Trò chuyện cùng bạn" }),
    );
    expect(screen.getByText(/soạn sẵn trên máy, không phải AI viết/)).toBeTruthy();
    fireEvent.change(
      screen.getByRole("textbox", { name: "Tin nhắn cho bạn đồng hành" }),
      { target: { value: "Mình hơi mệt" } },
    );
    await act(async () =>
      fireEvent.click(screen.getByRole("button", { name: "Gửi tin nhắn" })),
    );
    expect(screen.getByText(/Mệt một chút cũng không sao/)).toBeTruthy();
  });

  it("mở và tải lại đường dẫn HashRouter trong thư mục kho GitHub", async () => {
    enableBeta();
    window.history.replaceState({}, "", "/focus-buddy-/#/ban-dong-hanh");
    let app = render(
      <HashRouter>
        <App />
      </HashRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Tùy chỉnh bạn đồng hành" }),
    ).toBeTruthy();
    expect(navLink(BETA, "Nhiệm vụ học tập").getAttribute("href")).toBe(
      "#/nhiem-vu",
    );
    app.unmount();
    app = render(
      <HashRouter>
        <App />
      </HashRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Tùy chỉnh bạn đồng hành" }),
    ).toBeTruthy();
    await screen.findByRole("img", { name: "Cáo Mây đang đồng hành cùng bạn" });
    app.unmount();
    window.history.replaceState({}, "", "/");
  });

  it("lưu tên, phụ kiện và khung cảnh mới mà không đổi điểm", async () => {
    enableBeta();
    let app = mount("/ban-dong-hanh");
    fireEvent.click(await screen.findByRole("button", { name: /Rồng Đậu/ }));
    await waitFor(() => expect(saved().profile.companion).toBe("dragon"));
    fireEvent.change(
      screen.getByRole("textbox", { name: "Đặt một cái tên thật riêng" }),
      { target: { value: "Đậu Xanh" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Lưu tên" }));
    await waitFor(() => expect(saved().profile.buddy_name).toBe("Đậu Xanh"));
    fireEvent.keyDown(screen.getByRole("tab", { name: "Nhân vật" }), {
      key: "ArrowRight",
    });
    expect(document.activeElement).toBe(
      screen.getByRole("tab", { name: "Phong cách" }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Vương miện/ }));
    await waitFor(() => expect(saved().profile.accessory).toBe("crown"));
    fireEvent.click(screen.getByRole("tab", { name: "Không gian" }));
    fireEvent.click(screen.getByRole("button", { name: /Ngân hà/ }));
    await waitFor(() => expect(saved().profile.scene).toBe("space"));
    expect(saved().profile.total_xp).toBe(0);
    app.unmount();
    app = mount("/ban-dong-hanh");
    expect(
      await screen.findByRole("heading", { name: "Đậu Xanh" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("region", { name: /Không gian Ngân hà/ }),
    ).toBeTruthy();
    app.unmount();
  }, 15_000);

  it("giữ bạn nhỏ yên tĩnh và cho phép chơi một ván trong phiên tập trung", async () => {
    enableBeta();
    mount("/ban-dong-hanh");
    fireEvent.click(await screen.findByRole("button", { name: "Ôm một cái" }));
    expect(
      await screen.findByText("Một cái ôm cho bạn, một cái ôm cho mình!"),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mời bánh" }));
    expect(
      await screen.findByText("Ngon quá! Mình nạp đầy năng lượng rồi."),
    ).toBeTruthy();
    expect(localStorage.getItem(DEMO_STORAGE_KEY)).toBeNull();
    fireEvent.click(navLink(BETA, "Giờ tập trung"));
    fireEvent.click(
      screen.getByRole("button", { name: /^Bắt đầu \d+ phút$/ }),
    );
    await waitFor(() => expect(saved().focus_sessions).toHaveLength(1));
    fireEvent.click(navLink(BETA, "Bạn đồng hành"));
    const play = await screen.findByRole("button", { name: "Chơi cùng" });
    expect((play as HTMLButtonElement).disabled).toBe(true);
    expect(
      screen.getByText("Bạn đồng hành đang giữ yên lặng trong phiên tập trung."),
    ).toBeTruthy();
    const session = saved().focus_sessions[0];
    fireEvent.click(screen.getByRole("link", { name: "Mở bàn trò chơi" }));
    await screen.findByRole(
      "heading",
      { name: "Trò chơi tập trung" },
      { timeout: 4000 },
    );
    expect(
      screen.getByRole("link", { name: /Bước nhảy Đảo Mây/ }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Cánh lượn ngân hà/ }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: /Bước chân con số/ }));
    for (let n = 1; n <= 9; n++)
      fireEvent.click(await screen.findByRole("button", { name: `Số ${n}` }));
    expect(
      await screen.findByRole("heading", { name: "Hoàn thành rồi!" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Về đồng hồ" }));
    expect(screen.getByRole("timer")).toBeTruthy();
    expect(saved().focus_sessions[0]).toEqual(session);
    expect(saved().profile.total_xp).toBe(0);
  }, 15000);

  it("giữ vị trí nhập khi ứng dụng cập nhật đồng hồ và đóng hộp thoại bằng Escape", async () => {
    mount();
    fireEvent.click(
      screen.getByRole("button", { name: "Cài đặt & tài khoản" }),
    );
    const input = screen.getByRole("textbox", { name: "Biệt danh của em" });
    input.focus();
    fireEvent.change(input, { target: { value: "Mây Nhỏ" } });
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(document.activeElement).toBe(input);
    fireEvent.click(screen.getByRole("button", { name: "Lưu biệt danh" }));
    await waitFor(() => expect(saved().profile.display_name).toBe("Mây Nhỏ"));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
