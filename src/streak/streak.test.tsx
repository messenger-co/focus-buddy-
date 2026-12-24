import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Teacher } from "../teacher/teacher";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../cloud", () => ({ supabase: { rpc } }));

import ClassPost from "../teacher/ClassPost";
import BoardPage from "./BoardPage";
import ClassAsk from "./ClassAsk";
import LetterPop from "./LetterPop";
import { classLabel, listingProblem, readDay, type Day, type Letter } from "./server";
import { useDay } from "./useDay";

const an = { id: "s-1", username: "an8a", name: "Minh An" };
const day: Day = { days: 3, best: 5, fresh: false, board: null, classes: [], letters: [] };
const row = (place: number, name: string, className: string, days: number, me = false) => ({ place, name, class: className, days, me });
const letter: Letter = { id: "l-1", from: "Cô Nguyễn Thị Hoa", class: "8A", body: "Chào các em,\nmai nhớ mang vở.", at: "2026-12-24T03:00:00Z", mine: false };

/** What the database answers, by function. */
let answers: Record<string, unknown>;
const asked = (name: string) => rpc.mock.calls.filter(([one]) => one === name).map(([, args]) => args);

beforeEach(() => {
  answers = {};
  rpc.mockReset().mockImplementation(async (name: string) => {
    const found = answers[name];
    return found instanceof Error ? { data: null, error: { code: "P0001", message: found.message } } : { data: found ?? null, error: null };
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("a name on the board", () => {
  const told = (name: string, className: string) => listingProblem({ name, class: className })?.field ?? null;

  it("is the full name, with the class as it is called at school", () => {
    expect(told("Nguyễn Minh Anh", "8A")).toBeNull();
    expect(told("  Lê   Hoa ", "lớp 9/2")).toBeNull();
    for (const name of ["", "An", "An 8A", "Nguyễn 123", "Nguyễn_An", "<b>An</b> An"]) expect(told(name, "8A"), name).toBe("name");
    for (const klass of ["", "A8", "5A", "10A", "tám A"]) expect(told("Nguyễn Minh Anh", klass), klass).toBe("class");
  });

  it("puts one class under one name, however it is typed", () => {
    expect(["lớp 8 a1", "8A1", " Lớp 8a1 "].map(classLabel)).toEqual(["8A1", "8A1", "8A1"]);
  });
});

describe("the board", () => {
  const open = (props: Partial<Parameters<typeof BoardPage>[0]> = {}) => {
    const onChanged = vi.fn(async () => {});
    render(
      <MemoryRouter>
        <BoardPage student={an} teacher={null} day={day} now={Date.parse("2026-12-24T03:00:00Z")} onChanged={onChanged} onSignIn={null} {...props} />
      </MemoryRouter>,
    );
    return onChanged;
  };

  it("shows place, name, class and days, and marks the student's own line", async () => {
    answers.fb_board = { total: 5, mine: { place: 4, days: 3 }, rows: [row(1, "Trần Quốc Bảo", "9A", 23), row(2, "Phạm Lan Chi", "8A", 19), row(3, "Lê Dũng", "7B", 17), row(4, "Nguyễn Minh An", "8A", 3, true), row(4, "Vũ Hằng", "6C", 3)] };
    open({ day: { ...day, board: { name: "Nguyễn Minh An", class: "8A" } } });
    const mine = (await screen.findByText("Nguyễn Minh An")).closest("li")!;
    expect(mine.dataset.me).toBe("true");
    expect(mine.textContent).toContain("Lớp 8A (em)");
    expect(screen.getByText("Trần Quốc Bảo").closest("li")!.textContent).toMatch(/Hạng 1.*Lớp 9A.*23 ngày/);
    fireEvent.click(screen.getByRole("button", { name: "Lớp 8A" }));
    await waitFor(() => expect(asked("fb_board")).toContainEqual({ p_class: "8A" }));
  });

  it("lets nobody on without a full name and a class, and says who will see them", async () => {
    answers.fb_board = { total: 0, mine: null, rows: [] };
    const changed = open();
    const join = screen.getByRole("button", { name: "Đồng ý và lên bảng" });
    expect(screen.getByText(/Ai có tài khoản trên trang cũng thấy họ tên, lớp/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Họ và tên thật"), { target: { value: "An" } });
    await act(async () => void fireEvent.click(join));
    expect(screen.getByRole("alert").textContent).toContain("họ và tên thật");
    fireEvent.change(screen.getByLabelText("Họ và tên thật"), { target: { value: "Nguyễn Minh An" } });
    await act(async () => void fireEvent.click(join));
    expect(screen.getByRole("alert").textContent).toContain("ví dụ 8A");
    expect(asked("fb_board_join")).toEqual([]);
    fireEvent.change(screen.getByLabelText("Lớp"), { target: { value: "lớp 8a" } });
    await act(async () => void fireEvent.click(join));
    await waitFor(() => expect(asked("fb_board_join")).toEqual([{ p_name: "Nguyễn Minh An", p_class: "8A" }]));
    await waitFor(() => expect(changed).toHaveBeenCalled());
  });

  it("is for people with an account, and a teacher only reads it", async () => {
    const signIn = vi.fn();
    open({ student: null, day: null, onSignIn: signIn });
    fireEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(rpc).not.toHaveBeenCalled();
    cleanup();
    answers.fb_board = { total: 1, mine: null, rows: [row(1, "Trần Quốc Bảo", "9A", 23)] };
    open({ student: null, day: null, teacher: { id: "t-1", email: "hoa@truong.edu.vn", name: "", school: "", classes: [{ id: "aaaaaaaa", name: "9a" }] } });
    expect(await screen.findByText("Trần Quốc Bảo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lớp 9A" })).toBeTruthy();
    expect(screen.queryByLabelText("Họ và tên thật")).toBeNull();
    expect(asked("fb_student_day")).toEqual([]);
  });

  it("takes the code of a class and passes on what the server says about it", async () => {
    answers.fb_board = { total: 0, mine: null, rows: [] };
    answers.fb_class_join = new Error("Chưa có lớp nào dùng mã này. Em xem lại mã nhé.");
    const changed = open();
    const box = screen.getByRole("region", { name: "Nhập mã lớp" });
    fireEvent.change(within(box).getByLabelText("Mã lớp"), { target: { value: "k7m 2qp" } });
    await act(async () => void fireEvent.click(within(box).getByRole("button", { name: "Vào lớp" })));
    expect(await within(box).findByText(/Chưa có lớp nào dùng mã này/)).toBeTruthy();
    answers.fb_class_join = { id: "c-1", name: "8A", teacher: "" };
    await act(async () => void fireEvent.click(within(box).getByRole("button", { name: "Vào lớp" })));
    await waitFor(() => expect(changed).toHaveBeenCalled());
    expect(screen.getByRole("heading", { name: "Em đã vào lớp 8A" })).toBeTruthy();
    expect(asked("fb_class_join").at(-1)).toEqual({ p_code: "K7M 2QP" });
  });
});

describe("the place for the code", () => {
  it("is gone once the student has a class", () => {
    render(<ClassAsk day={{ ...day, classes: [{ id: "c-1", name: "8A", teacher: "" }] }} onChanged={async () => {}} />);
    expect(screen.queryByRole("region")).toBeNull();
  });
});

describe("a letter on the student's screen", () => {
  it("carries the words and the teacher's name, and goes away once it is put away", () => {
    vi.useFakeTimers();
    const done = vi.fn();
    render(<LetterPop letter={letter} more={1} onDone={done} />);
    const dialog = screen.getByRole("dialog", { name: "Thư của Cô Nguyễn Thị Hoa" });
    expect(dialog.textContent).toContain("mai nhớ mang vở.");
    expect(dialog.textContent).toContain("Gửi lớp 8A");
    fireEvent.click(within(dialog).getByRole("button", { name: "Đọc thư tiếp theo" }));
    act(() => void vi.advanceTimersByTime(400));
    expect(done).toHaveBeenCalledWith("l-1");
  });

  function Desk({ who }: { who: typeof an | null }) {
    const { day: known, letters, markOpened } = useDay(who);
    return (
      <>
        <p>{known ? `${known.days} ngày` : "chưa biết"}</p>
        {letters.map((one) => (
          <button key={one.id} type="button" onClick={() => markOpened(one.id)}>
            {one.from}
          </button>
        ))}
      </>
    );
  }

  it("is asked for when the page opens, told as read once, and does not come back while the server is slow", async () => {
    answers.fb_student_day = { ...day, letters: [letter] };
    render(<Desk who={an} />);
    fireEvent.click(await screen.findByRole("button", { name: letter.from }));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("3 ngày")).toBeTruthy();
    await waitFor(() => expect(asked("fb_letter_open")).toEqual([{ p_letter: "l-1" }]));
  });

  it("is never asked for with a teacher's account", () => {
    render(<Desk who={null} />);
    expect(screen.getByText("chưa biết")).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("says in plain words when the server has not got this part yet", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202", message: "Could not find the function" } });
    await expect(readDay()).rejects.toThrow("Phần này chưa mở trên máy chủ.");
  });
});

describe("a teacher's letters", () => {
  const teacher: Teacher = { id: "t-1", email: "hoa@truong.edu.vn", name: "Cô Hoa", school: "", classes: [{ id: "aaaaaaaa", name: "8A" }] };
  const coded = (students: { id: string; name: string; username: string }[]) => [{ id: "c-1", key: "aaaaaaaa", name: "8A", code: "K7M2QP", students }];
  const open = (who = teacher) => render(<MemoryRouter><ClassPost teacher={who} /></MemoryRouter>);

  it("go to the whole class or to one student in it", async () => {
    answers.fb_my_classes = coded([{ id: "s-1", name: "Minh An", username: "an8a" }]);
    answers.fb_letters_sent = [];
    open();
    fireEvent.change(await screen.findByLabelText("Lời thư"), { target: { value: "Chào các em" } });
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Gửi thư" })));
    await waitFor(() => expect(asked("fb_letter_send")).toEqual([{ p_class: "c-1", p_student: null, p_body: "Chào các em" }]));
    expect(await screen.findByText("Đã gửi 1 em lớp 8A.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Gửi"), { target: { value: "s-1" } });
    fireEvent.change(screen.getByLabelText("Lời thư"), { target: { value: "Em làm tốt lắm" } });
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Gửi thư" })));
    await waitFor(() => expect(asked("fb_letter_send").at(-1)).toEqual({ p_class: "c-1", p_student: "s-1", p_body: "Em làm tốt lắm" }));
  });

  it("wait until somebody is in the class, and the code says how to get in", async () => {
    answers.fb_my_classes = coded([]);
    answers.fb_letters_sent = [];
    open();
    expect((await screen.findByText("K7M 2QP")).getAttribute("aria-label")).toBe("K 7 M 2 Q P");
    expect((screen.getByRole("button", { name: "Gửi thư" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/gõ mã vào ô “Nhập mã lớp”/)).toBeTruthy();
  });

  it("ask for a name to sign with when the account has none", async () => {
    answers.fb_my_classes = coded([{ id: "s-1", name: "Minh An", username: "an8a" }]);
    answers.fb_letters_sent = [];
    open({ ...teacher, name: "" });
    fireEvent.change(await screen.findByLabelText("Lời thư"), { target: { value: "Chào các em" } });
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Gửi thư" })));
    expect(screen.getByRole("alert").textContent).toContain("họ và tên");
    expect(asked("fb_letter_send")).toEqual([]);
  });
});
