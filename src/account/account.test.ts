import { beforeEach, describe, expect, it, vi } from "vitest";
import { VISITED_KEY } from "../foundation/firstVisit";
import { teacherOf } from "../teacher/teacher";
import { accountError, passwordProblem } from "./server";
import { startAnew } from "./session";
import { bringAlong, GUEST, guestHasWork, layOut, openToGuests, readOwner, type Owner } from "./shelf";
import { cleanUsername, STUDENT_LIMITS, studentAddress, studentOf } from "./student";

describe("a username", () => {
  it("keeps the letters and digits that every keyboard has", () => {
    expect(cleanUsername("Minh Anh 8A")).toBe("minhanh8a");
    expect(cleanUsername("  Đỗ Đức-Huy ")).toBe("doduc-huy");
    expect(cleanUsername("_hoa..mai__7b_")).toBe("hoa.mai_7b");
    expect(cleanUsername("🙂 !?")).toBe("");
    expect(cleanUsername("x".repeat(60))).toHaveLength(STUDENT_LIMITS.username);
  });

  it("comes out the same however it is typed, or the student could not sign in again", () => {
    for (const typed of ["Nguyễn Thị Hoa", "bé_Bống 7B", "a._-b", `${"a".repeat(19)}-b`, "Trần.Văn.An"]) {
      const once = cleanUsername(typed);
      expect(cleanUsername(once)).toBe(once);
      expect(cleanUsername(typed.normalize("NFD"))).toBe(cleanUsername(typed.normalize("NFC")));
      expect(cleanUsername(typed.toUpperCase())).toBe(once);
    }
  });

  it("stands for an address that can never receive mail, and that must not change: accounts hang on it", () => {
    expect(studentAddress("minhanh8a")).toBe("minhanh8a@hocsinh.focus-buddy.invalid");
  });
});

describe("who is behind a session", () => {
  const student = { id: "s-1", email: studentAddress("minhanh8a"), is_anonymous: false, user_metadata: { student: { name: "  Minh   Anh " } } } as never;
  const teacher = { id: "t-1", email: "hoa@truong.edu.vn", is_anonymous: false, user_metadata: {} } as never;
  const guest = { id: "g-1", email: "", is_anonymous: true, user_metadata: {} } as never;

  it("is a student, a teacher or nobody, and never two of them", () => {
    expect(studentOf(student)).toEqual({ id: "s-1", username: "minhanh8a", name: "Minh Anh" });
    expect(teacherOf(student)).toBeNull();
    expect(teacherOf(teacher)?.email).toBe("hoa@truong.edu.vn");
    expect(studentOf(teacher)).toBeNull();
    for (const nobody of [guest, null, undefined]) expect([studentOf(nobody), teacherOf(nobody)]).toEqual([null, null]);
  });

  it("goes by the username when the name is missing or odd", () => {
    for (const odd of [undefined, {}, { student: null }, { student: { name: 7 } }, { student: { name: "   " } }])
      expect(studentOf({ id: "s-1", email: studentAddress("minhanh8a"), user_metadata: odd } as never)?.name).toBe("minhanh8a");
  });
});

describe("a password", () => {
  it("must be long enough and hard to guess, for a student too", () => {
    for (const weak of ["", "1234567", "12345678", "aaaaaaaa", "matkhau123", "MinhAnh8a"]) expect(passwordProblem(weak, "minhanh8a", "student"), weak).toBeTruthy();
    expect(passwordProblem("mèo con 88", "minhanh8a", "student")).toBeNull();
    for (const weak of ["123456789", "hoa@truong.edu.vn"]) expect(passwordProblem(weak, "Hoa@truong.edu.vn"), weak).toBeTruthy();
    expect(passwordProblem("bảng đen phấn trắng", "hoa@truong.edu.vn")).toBeNull();
    // Each of these letters takes three bytes, and the server reads no further than 72.
    expect(passwordProblem("ắ".repeat(25))).toBeTruthy();
  });

  it("is spoken about to the person who types it, also when only the server refuses", () => {
    expect(accountError({ code: "user_already_exists" }, "student")).toMatchObject({ field: "username", message: expect.stringMatching(/Em chọn tên khác/) });
    expect(accountError({ code: "user_already_exists" })).toMatchObject({ field: "email", message: expect.stringMatching(/Thầy cô/) });
    expect(accountError({ code: "invalid_credentials" }, "student").message).toBe("Tên đăng nhập hoặc mật khẩu chưa đúng.");
    expect(accountError({ code: "invalid_credentials" }).message).toBe("Email hoặc mật khẩu chưa đúng.");
    expect(accountError(new TypeError("Failed to fetch"), "student")).toMatchObject({ code: "offline", message: expect.stringMatching(/Em kiểm tra mạng/) });
    expect(accountError({ status: 429 }, "student").message).toMatch(/đợi vài phút/);
    for (const odd of [null, undefined, "x", { message: "relation does not exist" }]) expect(accountError(odd).message).toMatch(/Chưa làm được việc này/);
  });
});

/** A browser with little room: names and values together may take `room` letters. */
class SmallStorage implements Storage {
  private kept = new Map<string, string>();
  private readonly room: number;
  constructor(room: number) {
    this.room = room;
  }
  get length() {
    return this.kept.size;
  }
  key(i: number) {
    return [...this.kept.keys()][i] ?? null;
  }
  getItem(key: string) {
    return this.kept.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    let size = key.length + value.length;
    for (const [name, held] of this.kept) if (name !== key) size += name.length + held.length;
    if (size > this.room) throw new DOMException("full", "QuotaExceededError");
    this.kept.set(key, value);
  }
  removeItem(key: string) {
    this.kept.delete(key);
  }
  clear() {
    this.kept.clear();
  }
}

describe("several students at one computer", () => {
  const an: Owner = { id: "an", role: "student" };
  const binh: Owner = { id: "binh", role: "student" };
  const RECORD = "focus-buddy-research-v1";
  const PROGRESS = "focus-buddy-demo-v2";
  const seen = (storage: Storage = localStorage) => [storage.getItem(RECORD), storage.getItem(PROGRESS)];
  beforeEach(() => localStorage.clear());

  it("lets the first account take over what was saved before there were accounts", () => {
    localStorage.setItem(RECORD, "hồ sơ");
    expect(layOut(an)).toBe("kept");
    expect(seen()).toEqual(["hồ sơ", null]);
    expect(readOwner()).toEqual(an);
    expect(layOut(an)).toBe("same");
  });

  it("gives everybody their own things, and each finds them again", () => {
    localStorage.setItem(RECORD, "của An");
    layOut(an);
    expect(layOut(binh)).toBe("changed");
    expect(seen()).toEqual([null, null]);
    localStorage.setItem(PROGRESS, "của Bình");
    expect(layOut(an)).toBe("changed");
    expect(seen()).toEqual(["của An", null]);
    expect(layOut(binh)).toBe("changed");
    expect(seen()).toEqual([null, "của Bình"]);
    expect(layOut(binh)).toBe("same");
  });

  it("leaves alone what belongs to the computer or to other sites", () => {
    localStorage.setItem(VISITED_KEY, "1");
    localStorage.setItem("sb-abc-auth-token", "phiên");
    layOut(an);
    layOut(binh);
    expect(localStorage.getItem(VISITED_KEY)).toBe("1");
    expect(localStorage.getItem("sb-abc-auth-token")).toBe("phiên");
  });

  it("keeps guests and students apart, and each finds their own again", () => {
    localStorage.setItem(RECORD, "của khách");
    expect(layOut(GUEST)).toBe("kept");
    expect(readOwner()).toEqual(GUEST);
    // Somebody else signs in: what the guest did is not theirs.
    expect(layOut(an)).toBe("changed");
    expect(seen()).toEqual([null, null]);
    localStorage.setItem(RECORD, "của An");
    // An has signed out, and their things still lie here: not for a guest to look at.
    expect(openToGuests()).toBe(false);
    expect(layOut(GUEST)).toBe("changed");
    expect(openToGuests()).toBe(true);
    expect(seen()).toEqual(["của khách", null]);
    layOut(an);
    expect(seen()).toEqual(["của An", null]);
  });

  it("lets a guest who makes an account take their work along, but only when they ask for it", async () => {
    localStorage.setItem(RECORD, "của khách");
    layOut(GUEST);
    await bringAlong(true, async () => expect(layOut(binh)).toBe("kept"));
    expect(readOwner()).toEqual(binh);
    expect(seen()).toEqual(["của khách", null]);
    // It is Bình's now. The next guest starts from nothing.
    expect(layOut(GUEST)).toBe("changed");
    expect(seen()).toEqual([null, null]);
    localStorage.setItem(RECORD, "khách khác");
    await bringAlong(false, async () => expect(layOut(an)).toBe("changed"));
    expect(seen()).toEqual([null, null]);
    // Never what another student has saved, and never for a teacher.
    localStorage.setItem(RECORD, "của An");
    await bringAlong(true, async () => expect(layOut({ id: "chi", role: "student" })).toBe("changed"));
    expect(seen()).toEqual([null, null]);
    layOut(GUEST);
    await bringAlong(true, async () => expect(layOut({ id: "hoa", role: "teacher" })).toBe("changed"));
    expect(seen()).toEqual([null, null]);
    layOut(GUEST);
    expect(seen()).toEqual(["khách khác", null]);
  });

  it("forgets the wish when the account could not be made", async () => {
    localStorage.setItem(RECORD, "của khách");
    layOut(GUEST);
    await expect(bringAlong(true, () => Promise.reject(new Error("tên đã có người dùng")))).rejects.toThrow();
    expect(layOut(an)).toBe("changed");
  });

  it("knows whether a guest has left work worth taking along", () => {
    localStorage.setItem(PROGRESS, JSON.stringify({ focus_sessions: [{}] }));
    expect(guestHasWork()).toBe(false);
    layOut(GUEST);
    expect(guestHasWork()).toBe(true);
    localStorage.setItem(PROGRESS, JSON.stringify({ focus_sessions: [] }));
    expect(guestHasWork()).toBe(false);
    localStorage.setItem(RECORD, JSON.stringify({ consent: { granted: true } }));
    expect(guestHasWork()).toBe(true);
    localStorage.setItem(RECORD, "{hỏng");
    expect(guestHasWork()).toBe(false);
  });

  it("goes on where it stopped when the browser was closed halfway", () => {
    localStorage.setItem(RECORD, "của An");
    localStorage.setItem(PROGRESS, "cũng của An");
    layOut(an);
    localStorage.setItem(`focus-buddy-shelf-v1/an/${RECORD}`, "của An");
    localStorage.removeItem(RECORD);
    expect(layOut(binh)).toBe("changed");
    expect(seen()).toEqual([null, null]);
    layOut(an);
    expect(seen()).toEqual(["của An", "cũng của An"]);
  });

  it("changes nothing when there is no room to put things away", () => {
    // Room for what is there, and for little more than one of the longer names on the shelf.
    const small = new SmallStorage(330);
    small.setItem(RECORD, "a".repeat(120));
    small.setItem(PROGRESS, "b".repeat(90));
    layOut(an, small);
    expect(layOut(binh, small)).toBe("full");
    expect(seen(small)).toEqual(["a".repeat(120), "b".repeat(90)]);
    expect(readOwner(small)).toEqual(an);
  });

  it("does without a copy when there is room for only one", () => {
    const small = new SmallStorage(400);
    small.setItem(RECORD, "a".repeat(200));
    layOut(an, small);
    expect(layOut(binh, small)).toBe("changed");
    expect(seen(small)).toEqual([null, null]);
    layOut(an, small);
    expect(seen(small)).toEqual(["a".repeat(200), null]);
  });

  it("lets the page that is leaving save nothing more among the next one's things", () => {
    const write = Storage.prototype.setItem;
    // jsdom cannot load a page again, and says so.
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      sessionStorage.setItem("fb-hint", "1");
      startAnew();
      localStorage.setItem("focus-buddy-app-time-v1", "của An");
      localStorage.setItem("sb-session", "của Bình");
    } finally {
      Storage.prototype.setItem = write;
      said.mockRestore();
    }
    expect(localStorage.getItem("focus-buddy-app-time-v1")).toBeNull();
    expect(localStorage.getItem("sb-session")).toBe("của Bình");
    expect(sessionStorage.getItem("fb-hint")).toBeNull();
  });

  it("reads a broken mark as no mark", () => {
    localStorage.setItem("focus-buddy-account-v1", "{hỏng");
    expect(readOwner()).toBeNull();
    expect(layOut(an)).toBe("kept");
  });
});
