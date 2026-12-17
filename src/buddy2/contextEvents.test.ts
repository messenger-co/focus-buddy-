import { beforeEach, describe, expect, it } from "vitest";
import {
  BUDDY_PREFS_KEY,
  CONTEXT_SUMMARY_MAX,
  DEFAULT_BUDDY_PREFS,
  appendContextEvent,
  buildMinimalContextSummary,
  describeRoute,
  evaluateLocalContext,
  readBuddyPrefs,
  writeBuddyPrefs,
  type LocalContextEvent,
} from "./contextEvents";

describe("Buddy 2.0 opt-in local context & privacy controls", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists and clamps preferences cleanly in localStorage", () => {
    expect(readBuddyPrefs()).toEqual(DEFAULT_BUDDY_PREFS);
    const updated = {
      ...DEFAULT_BUDDY_PREFS,
      contextAware: false,
      muted: true,
      volume: 1.5,
      speed: "fast" as const,
      position: { x: 42.7, y: 128.4, snappedEdge: "right" as const },
    };
    writeBuddyPrefs(updated);
    const loaded = readBuddyPrefs();
    expect(loaded.contextAware).toBe(false);
    expect(loaded.muted).toBe(true);
    expect(loaded.volume).toBe(1);
    expect(loaded.speed).toBe("fast");
    expect(loaded.position).toEqual({ x: 43, y: 128, snappedEdge: "right" });
    expect(localStorage.getItem(BUDDY_PREFS_KEY)).toBeTruthy();
  });

  it("triggers supportive non-judgmental prompt on rapid tab/page switching", () => {
    const now = 100_000;
    const history: LocalContextEvent[] = [
      { id: "1", kind: "route_visit", route: "/", label: "Home", at: now - 15_000 },
      { id: "2", kind: "route_visit", route: "/tro-choi", label: "Games", at: now - 10_000 },
      { id: "3", kind: "route_visit", route: "/am-nhac", label: "Music", at: now - 5_000 },
      { id: "4", kind: "route_visit", route: "/nhiem-vu", label: "Missions", at: now - 1_000 },
    ];
    const reaction = evaluateLocalContext({
      pathname: "/nhiem-vu",
      history,
      now,
      completedSessionsCount: 0,
    });
    expect(reaction?.id).toBe("frequent-switching");
    expect(reaction?.expression).toBe("curious");
    expect(reaction?.action?.route).toBe("/tap-trung-vang");
    // Must never claim navigation proves distraction
    expect(reaction?.message.toLowerCase()).not.toContain("you are distracted");
  });

  it("celebrates task completions, supports interrupted sessions, and guides Golden Focus preparation", () => {
    const now = 500_000;
    const done = evaluateLocalContext({
      pathname: "/nhiem-vu",
      history: [],
      now,
      justCompletedTask: true,
    });
    expect(done?.id).toBe("task-completed");
    expect(done?.expression).toBe("happy");

    const interrupted = evaluateLocalContext({
      pathname: "/tap-trung",
      history: [],
      now,
      interruptedSession: true,
    });
    expect(interrupted?.id).toBe("session-interrupted");

    const goldenPrep = evaluateLocalContext({
      pathname: "/tap-trung-vang",
      history: [],
      now,
      goldenStage: "prepare",
    });
    expect(goldenPrep?.id).toBe("golden-prepare");
    expect(goldenPrep?.message).toMatch(/Không làm phiền/);

    // Once the student's schedule switches the reminder off, Buddy stays quiet here.
    const quiet = evaluateLocalContext({
      pathname: "/tap-trung-vang",
      history: [],
      now,
      goldenStage: "prepare",
      goldenReminder: false,
    });
    expect(quiet?.id).not.toBe("golden-prepare");
  });

  it("caps stored context history and summarizes minimally without private text", () => {
    let list: LocalContextEvent[] = [];
    for (let i = 0; i < 40; i++) {
      list = appendContextEvent(
        list,
        { kind: "route_visit", route: `/p-${i}`, label: `Page ${i}` },
        i * 1000,
      );
    }
    expect(list.length).toBeLessThanOrEqual(24);
    expect(describeRoute("/tap-trung-vang").labelVi).toContain("tập trung vàng");
    const summary = buildMinimalContextSummary({
      pathname: "/tap-trung-vang",
      completedSessionsCount: 3,
      popcornIndexMean: 3.4,
      journalSummaryText: "4 logs",
      recentRouteCount: 2,
    });
    expect(summary).toContain("page=/tap-trung-vang");
    expect(summary).toContain("sessions_done=3");
    expect(summary).toContain("self_assessment_mean=3.4/5");
  });

  it("sends the picked task's own steps and never cuts a field in half", () => {
    const steps =
      "Split the page: narrow left column (questions), wide right column (notes), strip at the bottom (summary). Read paragraph by paragraph.";
    const summary = buildMinimalContextSummary({
      pathname: "/tap-trung-vang",
      completedSessionsCount: 0,
      goldenStage: "prepare",
      goldenTask: "Cornell notes (Reading comprehension)",
      goldenTaskSteps: steps,
      recentRouteCount: 0,
    });
    expect(summary).toContain(`task_steps=${steps}`);
    // Steps only go with a task.
    expect(
      buildMinimalContextSummary({
        pathname: "/tap-trung-vang",
        completedSessionsCount: 0,
        goldenTaskSteps: steps,
        recentRouteCount: 0,
      }),
    ).not.toContain("task_steps");

    const full = buildMinimalContextSummary({
      pathname: "/tap-trung-vang",
      completedSessionsCount: 12,
      completedTasksCount: 9,
      cancelledSessionsCount: 4,
      goldenStage: "prepare",
      goldenTask: "Ghi chép Cornell (Đọc hiểu)".padEnd(70, "x"),
      goldenTaskSteps: "b".repeat(150),
      popcornIndexMean: 2.6,
      weakestSkill: "Kiểm soát sao nhãng khi dùng điện thoại".padEnd(48, "y"),
      journalSummaryText: "5 logs, 3 distracted study notes, 61% entertainment".padEnd(110, "z"),
      recentRouteCount: 3,
    });
    expect(full.length).toBeLessThanOrEqual(CONTEXT_SUMMARY_MAX);
    // Whatever does not fit is left out whole.
    for (const field of full.split("; ")) {
      expect(field).toMatch(/^[a-z_0-9]+=/);
    }
    expect(full).toContain("task_steps=");
    expect(full).not.toContain("journal=");
  });
});
