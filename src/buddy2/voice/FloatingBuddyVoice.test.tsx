import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FloatingBuddy from "../FloatingBuddy";
import { BUDDY_VOICE_ID } from "../../../supabase/functions/buddy-voice/voices.ts";
import * as coachApi from "../coachApi";
import { buddyBlipSynth } from "../blipAudio";
import { buddyVoice, type SpeakCallbacks, type SpeakRequest } from "./voicePlayer";
import { VOICE_PREFS_KEY } from "./voicePrefs";

function renderBuddy(kind: "fox" | "owl" = "fox") {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <FloatingBuddy kind={kind} color="mint" accessory="glasses" buddyName="Cáo Mây" suppressed={false} reducedMotion={true} />
    </MemoryRouter>,
  );
}

const REPLY: coachApi.BuddyCoachReply = {
  expression: "happy",
  animation: "happy",
  message: "Ồ! Bạn thử làm 20 phút trên giấy trước nhé.",
  source: "ai",
  modelUsed: "openai/gpt-oss-120b",
};

function ask(text = "Giúp mình tập trung với") {
  fireEvent.click(screen.getByRole("button", { name: /Trò chuyện với Buddy|Talk to Buddy/i }));
  const input = screen.getByRole("textbox", { name: /Nhắn tin cho Buddy|Message Buddy/i });
  fireEvent.change(input, { target: { value: text } });
  fireEvent.submit(input.closest("form")!);
}

describe("Buddy's AI voice", () => {
  let calls: Array<{ req: SpeakRequest; callbacks: SpeakCallbacks; cancel: ReturnType<typeof vi.fn> }>;

  beforeEach(() => {
    localStorage.clear();
    calls = [];
    vi.spyOn(coachApi, "askBuddyCoach").mockResolvedValue(REPLY);
    vi.spyOn(buddyVoice, "unlock").mockImplementation(() => {});
    vi.spyOn(buddyVoice, "level").mockReturnValue(0.4);
    vi.spyOn(buddyVoice, "speak").mockImplementation((req, callbacks = {}) => {
      const cancel = vi.fn();
      calls.push({ req, callbacks, cancel });
      return { key: req.text, cancel, progress: () => ({ played: 1, total: 2, complete: false }) };
    });
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("speaks without being turned on first", async () => {
    renderBuddy();
    ask();
    await waitFor(() => expect(calls.some((c) => c.req.purpose === "reply")).toBe(true));
    expect(calls.find((c) => c.req.purpose === "reply")!.req.voiceId).toBe(BUDDY_VOICE_ID);
  });

  it("stays on the original blips when the student turns the AI voice off", async () => {
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify({ enabled: false }));
    renderBuddy();
    ask();
    await waitFor(() => expect(screen.getByTestId("buddy2-root").getAttribute("data-buddy-state")).toBe("talking"));
    expect(buddyVoice.speak).not.toHaveBeenCalled();
    expect(screen.getByTestId("buddy2-root").getAttribute("data-voice-state")).toBe("off");
  });

  it("prepares with soft blips, stops them when speech starts, moves the mouth and finishes the line", async () => {
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify({ enabled: true }));
    const cue = vi.spyOn(buddyBlipSynth, "playCue");
    const stopAll = vi.spyOn(buddyBlipSynth, "stopAll");
    const blip = vi.spyOn(buddyBlipSynth, "playBlip");
    renderBuddy("owl");
    ask();
    // Opening the bubble greets first; the reply comes after it.
    await waitFor(() => expect(calls.some((c) => c.req.purpose === "reply")).toBe(true));
    const call = calls.find((c) => c.req.purpose === "reply")!;
    expect(calls[0].cancel).toHaveBeenCalled();
    const root = screen.getByTestId("buddy2-root");
    expect(call.req).toMatchObject({
      character: "owl",
      voiceId: BUDDY_VOICE_ID,
      speed: 1,
      purpose: "reply",
      shareable: false,
      text: "Ồ! Bạn thử làm hai mươi phút trên giấy trước nhé.",
    });
    expect(root.getAttribute("data-voice-state")).toBe("preparing");
    expect(cue).toHaveBeenCalledWith("prep");

    stopAll.mockClear();
    act(() => call.callbacks.onStart?.());
    expect(stopAll).toHaveBeenCalled();
    expect(root.getAttribute("data-voice-state")).toBe("speaking");
    expect(root.getAttribute("data-buddy-state")).toBe("talking");
    await waitFor(() => expect(screen.getAllByText(/Ồ! Bạn thử/).length).toBeGreaterThan(0));
    expect(blip).not.toHaveBeenCalled();

    act(() => call.callbacks.onEnd?.());
    expect(root.getAttribute("data-voice-state")).toBe("idle");
    expect(root.getAttribute("data-buddy-state")).not.toBe("talking");
  });

  it("falls back to blips with a subtle note when ElevenLabs speech fails", async () => {
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify({ enabled: true }));
    const blip = vi.spyOn(buddyBlipSynth, "playBlip");
    renderBuddy();
    ask();
    // Opening the bubble greets first; the reply comes after it.
    await waitFor(() => expect(calls.some((c) => c.req.purpose === "reply")).toBe(true));
    const call = calls.find((c) => c.req.purpose === "reply")!;
    expect(calls[0].cancel).toHaveBeenCalled();
    act(() =>
      call.callbacks.onError?.({ code: "voice_busy", message: "Giọng nói AI tạm thời không khả dụng." }),
    );
    expect(screen.getByTestId("buddy2-root").getAttribute("data-voice-state")).toBe("unavailable");
    await waitFor(() => expect(blip).toHaveBeenCalled());
    expect(screen.getByText(/Giọng nói AI tạm thời không khả dụng|AI voice unavailable/)).toBeTruthy();

    // The voice is on for everyone: the note is not repeated under every line.
    const before = calls.length;
    const input = screen.getByRole("textbox", { name: /Nhắn tin cho Buddy|Message Buddy/i });
    fireEvent.change(input, { target: { value: "Còn gì nữa không?" } });
    fireEvent.submit(input.closest("form")!);
    await waitFor(() => expect(calls.length).toBeGreaterThan(before));
    act(() =>
      calls.at(-1)!.callbacks.onError?.({ code: "voice_busy", message: "Giọng nói AI tạm thời không khả dụng." }),
    );
    await waitFor(() => expect(screen.getAllByText(/Bạn thử làm hai mươi phút|Ồ!/).length).toBeGreaterThan(0));
    expect(screen.queryByText(/Giọng nói AI tạm thời không khả dụng/)).toBeNull();
  });

  it("stops speaking at once on mute", async () => {
    localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify({ enabled: true }));
    renderBuddy();
    ask();
    // Opening the bubble greets first; the reply comes after it.
    await waitFor(() => expect(calls.some((c) => c.req.purpose === "reply")).toBe(true));
    const call = calls.find((c) => c.req.purpose === "reply")!;
    expect(calls[0].cancel).toHaveBeenCalled();
    act(() => call.callbacks.onStart?.());
    fireEvent.click(screen.getByRole("button", { name: /Tắt tiếng Buddy|Mute Buddy audio/i }));
    expect(call.cancel).toHaveBeenCalled();
    expect(screen.getByTestId("buddy2-root").getAttribute("data-voice-state")).toBe("idle");
  });
});

describe("speech synthesis", () => {
  it("is never done by the browser: no Web Speech API anywhere in the app or its servers", () => {
    const roots = ["src", "server", "supabase/functions", "server.ts", "index.html"];
    const banned = /\b(?:speechSynthesis|SpeechSynthesisUtterance|webkitSpeechSynthesis|responsiveVoice)\b/;
    const offenders: string[] = [];
    const visit = (path: string) => {
      if (statSync(path).isDirectory()) {
        for (const name of readdirSync(path)) if (name !== "node_modules") visit(join(path, name));
        return;
      }
      if (!/\.(?:ts|tsx|js|jsx|html)$/.test(path) || /\.test\.tsx?$/.test(path)) return;
      // Comments may name the API to say it is not used; code may not.
      const code = readFileSync(path, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|[^:])\/\/.*$/gm, "$1");
      if (banned.test(code)) offenders.push(path);
    };
    for (const root of roots) visit(root);
    expect(offenders).toEqual([]);
  });
});
