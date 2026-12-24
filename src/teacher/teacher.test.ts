import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { moveClass, readClass, saveClass, summarize, UNFILED, type ScannedStudent } from "../research/classSummary";
import { emptyResearch, grantConsent } from "../research/store";
import { NO_CLASS, openClassFor, readOpenClass, writeOpenClass } from "./openClass";
import { claimClass, gatherDropped } from "./owners";
import { className, cleanClasses, initialOf, LIMITS, teacherOf, type Teacher } from "./teacher";

const teacher = (over: Partial<Teacher> = {}): Teacher => ({
  id: "t-1",
  email: "hoa@truong.edu.vn",
  name: "Nguyễn Thị Hoa",
  school: "THCS Đồng Giao",
  classes: [
    { id: "aaaaaaaa", name: "8A" },
    { id: "bbbbbbbb", name: "8B" },
  ],
  ...over,
});
/** One scanned result, as a student's own record would give it. */
function student(participant: string, scannedAt = "2026-12-20T08:00:00.000Z"): ScannedStudent {
  const record = grantConsent(emptyResearch(), Date.parse("2026-11-20T08:00:00.000Z"), { guardianForm: true });
  return { scannedAt, summary: { ...summarize(record)!, participant } };
}
const codes = (id: string) => readClass(localStorage, id).map((one) => one.summary.participant);

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("the account as the server keeps it", () => {
  const user = { id: "t-1", email: "hoa@truong.edu.vn", is_anonymous: false };

  it("reads a teacher from it, and nobody from a guest", () => {
    expect(teacherOf({ ...user, user_metadata: { teacher: { name: " Hoa ", school: "", classes: [{ id: "aaaaaaaa", name: "8A" }] } } } as never)).toEqual({
      id: "t-1",
      email: "hoa@truong.edu.vn",
      name: "Hoa",
      school: "",
      classes: [{ id: "aaaaaaaa", name: "8A" }],
    });
    expect(teacherOf({ ...user, is_anonymous: true, user_metadata: {} } as never)).toBeNull();
    expect(teacherOf(null)).toBeNull();
  });

  it("does not trust what was put there by other means", () => {
    const odd = teacherOf({ ...user, user_metadata: { teacher: { name: 7, classes: [{ id: "../x", name: "8A" }, null, { id: "cccccccc", name: "x".repeat(90) }] } } } as never);
    expect(odd?.name).toBe("");
    expect(odd?.classes.every((one) => /^[a-z0-9]{8}$/.test(one.id) && one.name.length <= LIMITS.className)).toBe(true);
    expect(cleanClasses("8A")).toEqual([]);
    expect(cleanClasses(Array.from({ length: 40 }, (_, i) => ({ id: `class${String(i).padStart(3, "0")}`, name: `L${i}` })))).toHaveLength(LIMITS.classes);
  });

  it("writes a class name the way it stands on the register", () => {
    expect(className("  Lớp   8A ")).toBe("8A");
    expect(className("lớp 9 Toán")).toBe("9 Toán");
  });

  it("takes the initial from the given name, which comes last in Vietnamese", () => {
    expect(initialOf("Nguyễn Thị Hoa", "")).toBe("H");
    expect(initialOf("", "hoa@truong.edu.vn")).toBe("H");
  });
});

describe("which class is open", () => {
  const kept = { id: "bbbbbbbb", name: "8B", teacher: "t-1" };

  it("goes by the address first, then by what was open, then by the first class", () => {
    expect(openClassFor(teacher(), true, "aaaaaaaa", kept)?.name).toBe("8A");
    expect(openClassFor(teacher(), true, null, kept)?.name).toBe("8B");
    expect(openClassFor(teacher(), true, null, null)?.name).toBe("8A");
    expect(openClassFor(teacher(), true, NO_CLASS, kept)).toBeNull();
  });

  it("trusts the kept class only until the account is known, and never for somebody else", () => {
    expect(openClassFor(null, false, null, kept)?.name).toBe("8B");
    expect(openClassFor(null, true, null, kept)).toBeNull();
    expect(openClassFor(teacher({ id: "t-2", classes: [{ id: "dddddddd", name: "7C" }] }), true, null, kept)?.name).toBe("7C");
  });

  it("is kept on this computer, and forgotten on request", () => {
    writeOpenClass(kept);
    expect(readOpenClass()).toEqual(kept);
    writeOpenClass(null);
    expect(readOpenClass()).toBeNull();
    localStorage.setItem("focus-buddy-class-open-v1", "{broken");
    expect(readOpenClass()).toBeNull();
  });
});

describe("results of one class", () => {
  it("lie apart from those of another class", () => {
    saveClass([student("FB-AAAAAA")], localStorage, "aaaaaaaa");
    saveClass([student("FB-BBBBBB"), student("FB-CCCCCC")], localStorage, "bbbbbbbb");
    expect(codes("aaaaaaaa")).toEqual(["FB-AAAAAA"]);
    expect(codes("bbbbbbbb")).toEqual(["FB-BBBBBB", "FB-CCCCCC"]);
    expect(codes(UNFILED)).toEqual([]);
  });

  it("move as a whole, and a student who is in both classes keeps the newer result", () => {
    const newer = "2026-12-22T08:00:00.000Z";
    saveClass([student("FB-AAAAAA", newer), student("FB-BBBBBB")], localStorage, "aaaaaaaa");
    saveClass([student("FB-AAAAAA"), student("FB-CCCCCC")], localStorage, "bbbbbbbb");
    expect(moveClass("aaaaaaaa", "bbbbbbbb")).toBe(true);
    expect(codes("aaaaaaaa")).toEqual([]);
    expect(codes("bbbbbbbb")).toEqual(["FB-AAAAAA", "FB-CCCCCC", "FB-BBBBBB"]);
    expect(readClass(localStorage, "bbbbbbbb")[0].scannedAt).toBe(newer);
  });

  it("stay where they are when the browser has no room for them", () => {
    saveClass([student("FB-AAAAAA")], localStorage, "aaaaaaaa");
    const full = { getItem: (key: string) => localStorage.getItem(key), setItem: () => { throw new Error("QuotaExceededError"); }, removeItem: vi.fn() };
    expect(moveClass("aaaaaaaa", UNFILED, full)).toBe(false);
    expect(full.removeItem).not.toHaveBeenCalled();
  });
});

describe("a class that was dropped", () => {
  it("is looked after only by the teacher it belongs to", () => {
    claimClass("eeeeeeee", "t-1");
    claimClass("ffffffff", "t-2");
    saveClass([student("FB-AAAAAA")], localStorage, "eeeeeeee");
    saveClass([student("FB-BBBBBB")], localStorage, "ffffffff");
    expect(gatherDropped(teacher())).toBe(true);
    expect(codes(UNFILED)).toEqual(["FB-AAAAAA"]);
    // Said once, and the class of the other teacher is left alone.
    expect(gatherDropped(teacher())).toBe(false);
    expect(gatherDropped(teacher({ id: "t-2", classes: [{ id: "ffffffff", name: "6A" }] }))).toBe(false);
    expect(codes("ffffffff")).toEqual(["FB-BBBBBB"]);
    expect(gatherDropped(teacher({ id: "t-2", classes: [] }))).toBe(true);
    expect(codes(UNFILED)).toEqual(["FB-AAAAAA", "FB-BBBBBB"]);
  });
});
