import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FloatingBuddy from "./FloatingBuddy";
import * as coachApi from "./coachApi";

function renderBuddy(props: Partial<Parameters<typeof FloatingBuddy>[0]> = {}) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <FloatingBuddy
        kind="fox"
        color="mint"
        accessory="glasses"
        buddyName="Cáo Mây"
        suppressed={false}
        reducedMotion={true}
        {...props}
      />
    </MemoryRouter>,
  );
}

describe("FloatingBuddy 2.0 component", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders floating Buddy with selected species/color/accessory and toggles speech bubble", () => {
    renderBuddy({ kind: "owl", color: "sunshine", accessory: "sprout" });
    const root = screen.getByTestId("buddy2-root");
    expect(root).toBeTruthy();

    const avatarBtn = screen.getByRole("button", {
      name: /Trò chuyện với Buddy|Talk to Buddy/i,
    });
    fireEvent.click(avatarBtn);

    expect(
      screen.getByRole("textbox", { name: /Nhắn tin cho Buddy|Message Buddy/i }),
    ).toBeTruthy();
  });

  it("runs paper-reading animation concurrently with AI reply and supports click-to-reveal", async () => {
    let resolveAi!: (reply: coachApi.BuddyCoachReply) => void;
    const askSpy = vi.spyOn(coachApi, "askBuddyCoach").mockImplementation(
      () =>
        new Promise<coachApi.BuddyCoachReply>((res) => {
          resolveAi = res;
        }),
    );

    renderBuddy();
    fireEvent.click(
      screen.getByRole("button", { name: /Trò chuyện với Buddy|Talk to Buddy/i }),
    );
    const input = screen.getByRole("textbox", {
      name: /Nhắn tin cho Buddy|Message Buddy/i,
    });
    fireEvent.change(input, { target: { value: "Giúp mình tập trung nhé" } });
    fireEvent.submit(input.closest("form")!);

    expect(askSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      const state = screen
        .getByTestId("buddy2-root")
        .getAttribute("data-buddy-state");
      expect([
        "curious",
        "reaching_paper",
        "unfolding_paper",
        "reading_paper",
      ]).toContain(state);
    });

    resolveAi({
      expression: "happy",
      animation: "pointing",
      message: "Bắt đầu 20 phút tập trung vàng ngay nhé!",
      action: {
        label: "Mở 20 phút vàng",
        route: "/tap-trung-vang",
        kind: "start-golden",
      },
      source: "ai",
      modelUsed: "openai/gpt-oss-120b",
      reasoningEffort: "medium",
    });

    await waitFor(
      () => {
        expect(
          screen.getByText(/Bắt đầu 20 phút tập trung vàng ngay nhé!/),
        ).toBeTruthy();
      },
      { timeout: 3000 },
    );
    // The reply says it was written by the AI, and by which model.
    expect(screen.getByText("AI trả lời · gpt-oss-120b")).toBeTruthy();
    // The question went out with the conversation so far (none yet).
    expect(askSpy.mock.calls[0][0].recentConversation).toEqual([]);

    await waitFor(
      () => {
        const state = screen
          .getByTestId("buddy2-root")
          .getAttribute("data-buddy-state");
        expect(["talking", "pointing"]).toContain(state);
      },
      { timeout: 3000 },
    );
  });

  it("ignores the click that ends a drag but opens the bubble on the next tap, even after a touch drag", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(10_000);
    renderBuddy();
    const avatarBtn = screen.getByRole("button", { name: /Trò chuyện với Buddy|Talk to Buddy/i });
    const drag = (pointerType: string) => {
      fireEvent.pointerDown(avatarBtn, { pointerId: 7, pointerType, button: 0, clientX: 200, clientY: 300 });
      fireEvent.pointerMove(avatarBtn, { pointerId: 7, pointerType, clientX: 150, clientY: 240 });
      fireEvent.pointerUp(avatarBtn, { pointerId: 7, pointerType, button: 0, clientX: 150, clientY: 240 });
    };
    const bubbleInput = () => screen.queryByRole("textbox", { name: /Nhắn tin cho Buddy|Message Buddy/i });

    // Mouse drag: the browser fires a click right after the drag; it must not open the bubble.
    drag("mouse");
    fireEvent.click(avatarBtn);
    expect(bubbleInput()).toBeNull();

    // Touch drag: no click follows; the user's next tap must open the bubble.
    now.mockReturnValue(12_000);
    drag("touch");
    now.mockReturnValue(13_000);
    fireEvent.click(avatarBtn);
    expect(bubbleInput()).toBeTruthy();
  });

  it("rises clear of controls marked data-buddy-avoid and settles back once they go", async () => {
    // jsdom's viewport is 1024 x 768, so Buddy (84 px on laptops) rests at y = 768 - 84 - 24 = 660.
    const zone = (top: number, height: number) => {
      const el = document.createElement("div");
      el.setAttribute("data-buddy-avoid", "");
      el.getBoundingClientRect = () =>
        ({ x: 0, y: top, left: 0, right: 1024, top, bottom: top + height, width: 1024, height, toJSON: () => ({}) }) as DOMRect;
      document.body.appendChild(el);
      return el;
    };
    const composer = zone(700, 60);
    try {
      renderBuddy();
      const root = screen.getByTestId("buddy2-root");
      // Clear of the composer by an 8 px gap: 700 - 8 - 84 = 608.
      await waitFor(() => expect(root.style.transform).toContain("translateY(608px)"));

      // A notice stacked on the composer: Buddy rises above both (520 - 8 - 84 = 428).
      const notice = zone(520, 100);
      await waitFor(() => expect(root.style.transform).toContain("translateY(428px)"));

      notice.remove();
      composer.remove();
      await waitFor(() => expect(root.style.transform).toContain("translateY(660px)"));
    } finally {
      document.querySelectorAll("[data-buddy-avoid]").forEach((el) => el.remove());
    }
  });

  describe("tucking away while the student reads", () => {
    // jsdom has no visualViewport, so Buddy sizes itself from innerWidth/innerHeight.
    const keys = ["innerWidth", "innerHeight", "scrollY"] as const;
    const saved = keys.map((key) => [key, Object.getOwnPropertyDescriptor(window, key)] as const);
    const setWindow = (key: (typeof keys)[number], value: number) =>
      Object.defineProperty(window, key, { configurable: true, writable: true, value });
    const scrollPage = (y: number) => {
      setWindow("scrollY", y);
      fireEvent.scroll(window);
    };

    beforeEach(() => setWindow("scrollY", 0));
    afterEach(() => {
      for (const [key, descriptor] of saved) {
        if (descriptor) Object.defineProperty(window, key, descriptor);
      }
    });

    it("tucks into the edge on a phone once the page scrolls, and comes back on a tap", async () => {
      setWindow("innerWidth", 390);
      setWindow("innerHeight", 844);
      renderBuddy();
      const root = screen.getByTestId("buddy2-root");
      // Phone: Buddy is 74 px and rests in the corner at x = 390 - 74 - 10, y = 844 - 74 - 16.
      await waitFor(() => expect(root.style.transform).toContain("translateX(306px)"));
      expect(root.style.transform).toContain("translateY(754px)");

      // A small nudge is not reading yet.
      scrollPage(20);
      expect(root.className).not.toContain("is-tucked");

      scrollPage(260);
      await waitFor(() => expect(root.className).toContain("is-tucked"));
      // Only 28 px of the 58 px tucked Buddy stays on screen; its bottom edge stays put.
      await waitFor(() => expect(root.style.transform).toContain("translateX(362px)"));
      expect(root.style.transform).toContain("translateY(770px)");

      fireEvent.click(screen.getByRole("button", { name: "Mở Buddy từ mép màn hình" }));
      expect(root.className).not.toContain("is-tucked");
      expect(screen.getByRole("textbox", { name: /Nhắn tin cho Buddy/i })).toBeTruthy();

      // Tucking is not minimizing: once the bubble closes, Buddy waits in its corner.
      fireEvent.click(screen.getByRole("button", { name: /Trò chuyện với Buddy/i }));
      await waitFor(() => expect(root.style.transform).toContain("translateX(306px)"));
      expect(root.className).not.toContain("is-peeking");
    });

    it("steps into the edge on arrival when it would stand on a line of the page", async () => {
      sessionStorage.setItem("fb-buddy-hint-seen", "1");
      setWindow("innerWidth", 390);
      setWindow("innerHeight", 844);
      const rect = (left: number, top: number, width: number, height: number) =>
        ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;
      const page = document.createElement("main");
      page.innerHTML = "<p>Một dòng chữ chạy tới góc màn hình</p>";
      document.body.append(page);
      page.querySelector("p")!.getBoundingClientRect = () => rect(20, 770, 350, 24);
      const line = vi.fn(() => [rect(20, 770, 320, 24)]);
      const own = Object.getOwnPropertyDescriptor(Range.prototype, "getClientRects");
      Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: line });
      try {
        renderBuddy();
        const root = screen.getByTestId("buddy2-root");
        await waitFor(() => expect(root.className).toContain("is-tucked"), { timeout: 4000 });
      } finally {
        page.remove();
        sessionStorage.clear();
        if (own) Object.defineProperty(Range.prototype, "getClientRects", own);
        else delete (Range.prototype as { getClientRects?: unknown }).getClientRects;
      }
    });

    it("stays in its corner on a desktop while the page scrolls", async () => {
      setWindow("innerWidth", 1440);
      renderBuddy();
      const root = screen.getByTestId("buddy2-root");
      scrollPage(600);
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(root.className).not.toContain("is-tucked");
      expect(screen.getByRole("button", { name: /Trò chuyện với Buddy/i })).toBeTruthy();
    });
  });

  it("handles simple greetings locally with zero API calls, waving animation, and zero TTS", async () => {
    const askSpy = vi.spyOn(coachApi, "askBuddyCoach");
    const speakMock = vi.fn();
    Object.defineProperty(window, "speechSynthesis", {
      value: { speak: speakMock, cancel: vi.fn() },
      configurable: true,
    });

    renderBuddy();
    fireEvent.click(
      screen.getByRole("button", { name: /Trò chuyện với Buddy|Talk to Buddy/i }),
    );
    const input = screen.getByRole("textbox", {
      name: /Nhắn tin cho Buddy|Message Buddy/i,
    });
    fireEvent.change(input, { target: { value: "Xin chào!" } });
    fireEvent.submit(input.closest("form")!);

    expect(askSpy).not.toHaveBeenCalled();
    await waitFor(
      () => {
        expect(screen.getByText(/Chào bạn!/)).toBeTruthy();
      },
      { timeout: 2500 },
    );
    // A prewritten reply is labelled as such, never as AI.
    expect(screen.getByText("Câu soạn sẵn · không phải AI")).toBeTruthy();
    expect(speakMock).not.toHaveBeenCalled();
  });

  it("completely hides and silences Buddy when suppressed during active Golden Focus", () => {
    renderBuddy({ suppressed: true });
    expect(screen.queryByTestId("buddy2-root")).toBeNull();
  });

  it("exposes audio, privacy, minimize, and dismiss/recall controls", async () => {
    renderBuddy();
    fireEvent.click(
      screen.getByRole("button", { name: /Trò chuyện với Buddy|Talk to Buddy/i }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: /Cài đặt âm thanh và quyền riêng tư|Audio and privacy settings/i,
      }),
    );
    expect(
      screen.getByRole("checkbox", { name: /Gợi ý theo ngữ cảnh|In-app context tips/i }),
    ).toBeTruthy();
    // Buddy's AI voice is on by default and is no longer called a beta.
    expect(
      (screen.getByRole("checkbox", { name: /Giọng nói của Buddy/i }) as HTMLInputElement).checked,
    ).toBe(true);
    expect(screen.queryByText(/BETA/)).toBeNull();
    expect(
      screen.getByRole("button", { name: /Xóa lịch sử|Clear history/i }),
    ).toBeTruthy();

    // Minimize collapses into edge peek button
    fireEvent.click(
      screen.getByRole("button", {
        name: /Thu gọn Buddy vào mép|Minimize Buddy to screen edge/i,
      }),
    );
    await waitFor(() => {
      expect(
        screen.queryByRole("textbox", {
          name: /Nhắn tin cho Buddy|Message Buddy/i,
        }),
      ).toBeNull();
    });

    // Reopen and dismiss -> shows recall button after brief fly-out
    fireEvent.click(
      screen.getByRole("button", {
        name: /Mở Buddy từ mép màn hình|Wake Buddy from screen edge/i,
      }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Ẩn Buddy|Dismiss Buddy/i }),
    );
    expect(
      await screen.findByRole("button", {
        name: /Gọi Buddy trở lại|Summon Buddy coach/i,
      }),
    ).toBeTruthy();
  });
});
