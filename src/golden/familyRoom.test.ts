import { beforeEach, describe, expect, it } from "vitest";
import {
  childIn,
  createFamilyRoom,
  familyOutcome,
  parentsIn,
  parseMember,
  supabaseRoomTransport,
  type ParentMeta,
} from "./familyRoom";
import { fakeRealtime } from "./testRealtime";

let rt: ReturnType<typeof fakeRealtime>;
const transport = () => supabaseRoomTransport(rt.client);

beforeEach(() => {
  localStorage.clear();
  rt = fakeRealtime();
});

describe("family room", () => {
  it("lets a parent join with the code and follows one session round", () => {
    const child = createFamilyRoom("child", transport(), localStorage, Date.now, () => "4821");
    const parent = createFamilyRoom("parent", transport(), null);
    child.create();
    expect(child.getState()).toMatchObject({ code: "4821", status: "live", self: { role: "child", round: 1, stage: "prepare" } });

    parent.join("48a1");
    expect(parent.getState().code).toBeNull();
    parent.join("4821");
    expect(childIn(parent.getState())).toMatchObject({ role: "child", round: 1, stage: "prepare" });
    expect(parentsIn(child.getState(), 1)).toEqual([expect.objectContaining({ ready: false, result: "pending" })]);
    expect(child.getState().parentSeenRound).toBe(1);

    parent.setParent({ ready: true });
    expect(parentsIn(child.getState(), 1)[0].ready).toBe(true);
    child.setChild("work", false);
    expect(childIn(parent.getState())?.stage).toBe("work");
    child.setChild("done", false);
    parent.setParent({ result: "done" });
    expect(familyOutcome(parentsIn(child.getState(), 1), false)).toBe("both-done");

    // A new session is a new round: the parent starts it unanswered.
    child.setChild("prepare", false);
    expect(child.getState().self).toMatchObject({ round: 2, stage: "prepare" });
    expect(parent.getState().self).toMatchObject({ round: 2, ready: false, result: "pending" });
    expect(parentsIn(child.getState(), 1)).toEqual([]);
  });

  it("picks another code when the first one is already in use", () => {
    const first = createFamilyRoom("child", transport(), null, Date.now, () => "1111");
    first.create();
    const codes = ["1111", "2222"];
    const second = createFamilyRoom("child", transport(), null, Date.now, () => codes.shift()!);
    second.create();
    expect(second.getState().code).toBe("2222");
    expect(Object.keys(rt.members("1111"))).toHaveLength(1);
  });

  it("reopens a saved room after a reload with the same code and member", () => {
    const child = createFamilyRoom("child", transport(), localStorage, Date.now, () => "3030");
    child.create();
    child.setChild("work", false);
    const key = Object.keys(rt.members("3030"))[0];
    const reloaded = createFamilyRoom("child", transport(), localStorage);
    expect(reloaded.getState()).toMatchObject({ code: "3030", status: "live", self: { stage: "work" } });
    expect(Object.keys(rt.members("3030"))).toEqual([key]);
    reloaded.leave();
    expect(localStorage.getItem("focus-buddy-family-room-v1")).toBeNull();
    // An old save is not reopened.
    const old = createFamilyRoom("child", transport(), localStorage, () => Date.now() + 5 * 60 * 60 * 1000);
    expect(old.getState().code).toBeNull();
  });

  it("ignores presence it cannot read and counts only rounds both finished", () => {
    const child = createFamilyRoom("child", transport(), null, Date.now, () => "7777");
    child.create();
    rt.inject("7777", "x1", { role: "parent", round: 1, result: "done", name: "Lan" });
    rt.inject("7777", "x2", { role: "teacher", round: 1 });
    rt.inject("7777", "x3", { role: "parent", round: 0, result: "done" });
    expect(child.getState().others).toEqual([{ key: "x1", role: "parent", round: 1, ready: false, result: "done" }]);
    expect(parseMember("k", { role: "child", round: 2, stage: "nap" })).toBeNull();

    const p = (result: ParentMeta["result"]): ParentMeta => ({ role: "parent", round: 1, ready: true, result });
    expect(familyOutcome([p("done")], false)).toBe("both-done");
    expect(familyOutcome([p("done")], true)).toBe("not-both");
    expect(familyOutcome([p("pending")], false)).toBe("not-both");
    expect(familyOutcome([p("done"), p("phone")], false)).toBe("not-both");
    expect(familyOutcome([p("stopped")], false)).toBe("not-both");
    expect(familyOutcome([], false)).toBe("not-both");
  });

  it("does nothing without a Realtime server", () => {
    const child = createFamilyRoom("child", null, null);
    child.create();
    expect(child.getState()).toMatchObject({ code: null, status: "idle" });
  });
});
