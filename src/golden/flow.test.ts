import { describe, expect, it } from "vitest";
import { newFlow, readFlow } from "./flow";

const store = (value: unknown) => ({ getItem: () => (typeof value === "string" ? value : JSON.stringify(value)) });

describe("saved golden flow", () => {
  it("falls back to a fresh flow for missing or corrupted data", () => {
    expect(readFlow(store("{not json"))).toEqual(newFlow());
    expect(readFlow({ getItem: () => null })).toEqual(newFlow());
  });

  it("drops unknown tasks, bad values and restarts stages that need a task", () => {
    const flow = readFlow(
      store({
        stage: "evaluate",
        taskId: "khong-ton-tai",
        grade: 12,
        energy: "turbo",
        checks: ["dnd", "hack"],
        evaluation: { completion: "maybe", distractions: -4, focusRating: 9, reflection: 5 },
        history: [{ taskId: "doc-tom-tat", completion: "done", focusRating: 4 }, { taskId: "x", completion: "done" }],
      }),
    );
    expect(flow).toMatchObject({
      stage: "choose",
      taskId: null,
      grade: null,
      energy: "medium",
      checks: ["dnd"],
      evaluation: { completion: "done", distractions: 0, focusRating: 3, reflection: "" },
    });
    expect(flow.history).toEqual([
      { taskId: "doc-tom-tat", taskType: "doc-hieu", completion: "done", focusRating: 4, endedEarly: false },
    ]);
  });

  it("keeps a valid in-progress flow", () => {
    const flow = readFlow(store({ stage: "prepare", taskId: "quan-sat-15", grade: 8, energy: "low", selectedBy: "student" }));
    expect(flow).toMatchObject({ stage: "prepare", taskId: "quan-sat-15", grade: 8, energy: "low", selectedBy: "student" });
  });
});
