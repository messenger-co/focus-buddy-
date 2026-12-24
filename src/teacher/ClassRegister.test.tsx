import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("../cloud", () => ({ supabase: { rpc } }));

import type { CodedClass } from "../streak/server";
import ClassRegister from "./ClassRegister";
import { byName, invitation, matches } from "./names";
import type { Page, Teacher } from "./teacher";
import { useClasses } from "./useClasses";

const teacher: Teacher = { id: "t-1", email: "hoa@truong.edu.vn", name: "Cô Hoa", school: "", classes: [{ id: "aaaaaaaa", name: "8A" }] };
const student = (id: string, name: string, works = 0) => ({ id, name, username: `${id}8a`, works });
const coded = (students: ReturnType<typeof student>[], more: Partial<CodedClass> = {}): CodedClass[] => [
  { id: "c-1", key: "aaaaaaaa", name: "8A", code: "K7M2QP", students, works: students.reduce((n, s) => n + s.works, 0), fresh: 0, ...more },
];

/** What the database answers, by function; a function here is asked with the arguments. */
let answers: Record<string, unknown>;
const asked = (name: string) => rpc.mock.calls.filter(([one]) => one === name).map(([, args]) => args);

function Desk({ who, first }: { who: Teacher; first: Page }) {
  const [page, setPage] = useState(first);
  return <ClassRegister one={who.classes[0]} cover={0} teacher={who} classes={useClasses(who)} page={page} onPage={setPage} onClass={() => {}} />;
}
const open = (first: Page = "hoc-sinh", who = teacher) =>
  render(
    <MemoryRouter>
      <Desk who={who} first={first} />
    </MemoryRouter>,
  );
const press = (name: string | RegExp, inside: ReturnType<typeof within> | typeof screen = screen) => act(async () => void fireEvent.click(inside.getByRole("button", { name })));

beforeEach(() => {
  localStorage.clear();
  answers = { fb_letters_sent: [] };
  rpc.mockReset().mockImplementation(async (name: string, args: unknown) => {
    const found = typeof answers[name] === "function" ? (answers[name] as (args: unknown) => unknown)(args) : answers[name];
    return found instanceof Error ? { data: null, error: { code: "P0001", message: found.message } } : { data: found ?? null, error: null };
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("names in a class list", () => {
  it("go by the given name, which comes last", () => {
    const names = ["Nguyễn Minh Anh", "Trần Quốc Bảo", "Đặng Gia Huy", "Lê Hoàng Anh", "Vũ Ánh"].map((name, i) => ({ name, username: `u${i}` }));
    expect([...names].sort(byName).map((s) => s.name)).toEqual(["Lê Hoàng Anh", "Nguyễn Minh Anh", "Vũ Ánh", "Trần Quốc Bảo", "Đặng Gia Huy"]);
  });

  it("are found without marks as well", () => {
    const one = { name: "Đặng Gia Huy", username: "huy8a" };
    for (const typed of ["đặng", "dang", "GIA", "huy8", " Huy "]) expect(matches(one, typed), typed).toBe(true);
    expect(matches(one, "minh")).toBe(false);
  });
});

describe("the invitation for the chat of the class", () => {
  it("says where to go and what to type, and nothing about any student", () => {
    const text = invitation({ name: "8A", code: "K7M2QP" });
    expect(text).toContain("lớp 8A");
    expect(text).toContain("K7M2QP");
    expect(text).toContain(`${window.location.origin}${window.location.pathname}#/`);
  });
});

describe("the students of a class", () => {
  it("get in with the code, and the page says how until the first one is there", async () => {
    answers.fb_my_classes = coded([]);
    open();
    expect((await screen.findAllByText("K7M 2QP"))[0].getAttribute("aria-label")).toBe("K 7 M 2 Q P");
    expect(screen.getByText(/gõ mã vào ô “Nhập mã lớp”/)).toBeTruthy();
    // On the wall, the code stands there with whoever has come in.
    await press("Chiếu mã lên bảng");
    const wall = within(screen.getByRole("dialog", { name: "Mã lớp 8A" }));
    expect(wall.getByText("0 em đã vào.")).toBeTruthy();
    answers.fb_my_classes = coded([student("s-1", "Minh An")]);
    vi.useFakeTimers();
    await press("Đóng bảng mã");
    await press("Chiếu lên bảng");
    await act(async () => void (await vi.advanceTimersByTimeAsync(6100)));
    expect(screen.getByText("1 em đã vào.")).toBeTruthy();
    expect(within(screen.getByRole("dialog")).getByText("Minh An")).toBeTruthy();
  });

  it("are taken off the list only after a second press, which says what goes along", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An", 2), student("s-2", "Bình")]);
    open();
    await screen.findByText("Bình");
    await press("Đưa Minh An ra khỏi lớp 8A");
    expect(asked("fb_class_remove")).toEqual([]);
    const sure = screen.getByRole("group", { name: "Đưa Minh An ra khỏi lớp?" });
    expect(sure.textContent).toContain("2 ảnh em đã gửi bị xóa");
    await press("Thôi", within(sure));
    expect(screen.queryByRole("group")).toBeNull();
    await press("Đưa Minh An ra khỏi lớp 8A");
    answers.fb_my_classes = coded([student("s-2", "Bình")]);
    await press("Đưa ra khỏi lớp");
    await waitFor(() => expect(asked("fb_class_remove")).toEqual([{ p_class: "c-1", p_student: "s-1" }]));
    await waitFor(() => expect(screen.queryByText("Minh An")).toBeNull());
  });

  it("can be searched once the list is long", async () => {
    answers.fb_my_classes = coded(Array.from({ length: 12 }, (_, i) => student(`s-${i}`, `Nguyễn ${["An", "Bảo", "Chi", "Dũng", "Hằng", "Huy", "Linh", "Mạnh", "Nga", "Phúc", "Quân", "Vy"][i]}`)));
    open();
    fireEvent.change(await screen.findByLabelText("Tìm học sinh"), { target: { value: "hang" } });
    expect(within(screen.getByRole("tabpanel")).getAllByRole("listitem").map((li) => li.querySelector("strong")?.textContent)).toEqual(["Nguyễn Hằng"]);
  });
});

describe("the work they sent", () => {
  const work = (n: number, more = {}) => ({ id: `w-${n}`, student: "s-1", name: "Minh An", title: `Bài ${n}`, at: `2026-12-2${n}T03:00:00Z`, seen: false, thumb: "/9j/thumb", ...more });

  it("is opened one by one, is then no longer new, and can be answered with a letter", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An", 2)], { fresh: 2 });
    answers.fb_class_works = { total: 2, rows: [work(3), work(2)] };
    answers.fb_work_open = "/9j/photo";
    open("bai-lam");
    const first = await screen.findByRole("button", { name: "Mở bài của Minh An: Bài 3, chưa xem" });
    expect(screen.getByRole("tab", { name: /Bài làm/ }).textContent).toContain("2 chưa xem");
    // Laying the photos out does not open any of them.
    expect(asked("fb_work_open")).toEqual([]);
    await act(async () => void fireEvent.click(first));
    const viewer = within(screen.getByRole("dialog", { name: "Minh An" }));
    expect((await viewer.findByRole("img")).getAttribute("src")).toBe("data:image/jpeg;base64,/9j/photo");
    expect(asked("fb_work_open")).toEqual([{ p_work: "w-3" }]);
    await press("Ảnh tiếp theo", viewer);
    await waitFor(() => expect(asked("fb_work_open")).toHaveLength(2));
    await press("Viết thư cho Minh An");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect((screen.getByLabelText("Lời thư") as HTMLTextAreaElement).value).toBe("Về bài “Bài 2”:\n");
    expect((screen.getByLabelText("Gửi") as HTMLSelectElement).value).toBe("s-1");
    // The heading alone is no letter.
    await press("Gửi thư");
    expect(screen.getByRole("alert").textContent).toContain("viết vài dòng");
    expect(asked("fb_letter_send")).toEqual([]);
  });

  it("comes 24 at a time, and only what a teacher takes down goes", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An", 30)]);
    const all = Array.from({ length: 30 }, (_, i) => work(1, { id: `w-${i}`, title: `Bài ${i}`, at: new Date(Date.UTC(2026, 11, 24) - i * 60_000).toISOString(), seen: true }));
    answers.fb_class_works = ({ p_before }: { p_before: string | null }) => ({ total: 30, rows: all.filter((w) => !p_before || w.at < p_before).slice(0, 24) });
    answers.fb_work_open = "/9j/photo";
    open("bai-lam");
    await press("Xem thêm 6 ảnh", await screen.findByRole("button", { name: "Xem thêm 6 ảnh" }).then(() => screen));
    await waitFor(() => expect(screen.getAllByRole("button", { name: /^Mở bài của/ })).toHaveLength(30));
    await press("Mở bài của Minh An: Bài 29");
    await screen.findByRole("img");
    await press("Gỡ ảnh");
    expect(asked("fb_work_remove")).toEqual([]);
    await press(/Bấm lần nữa để gỡ/);
    await waitFor(() => expect(asked("fb_work_remove")).toEqual([{ p_work: "w-29" }]));
    expect(screen.queryByRole("button", { name: "Mở bài của Minh An: Bài 29" })).toBeNull();
    expect(screen.getAllByRole("button", { name: /^Mở bài của/ })).toHaveLength(29);
  });

  it("can be narrowed to one student, who stays picked when their last photo is taken back", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An", 1), student("s-2", "Bình", 2)]);
    answers.fb_class_works = ({ p_student }: { p_student: string | null }) => ({ total: 1, rows: p_student === "s-1" ? [] : [work(3, { name: "Bình", student: "s-2" })] });
    open();
    await press("Xem 1 bài làm của Minh An", await screen.findByText("Bình").then(() => screen));
    expect(asked("fb_class_works").at(-1)).toEqual({ p_class: "c-1", p_student: "s-1", p_before: null });
    expect(await screen.findByText("Chưa có bài làm nào")).toBeTruthy();
    const pick = screen.getByLabelText("Của") as HTMLSelectElement;
    expect(pick.selectedOptions[0].textContent).toBe("Minh An (1)");
    fireEvent.change(pick, { target: { value: "" } });
    expect(await screen.findByRole("button", { name: /^Mở bài của Bình/ })).toBeTruthy();
  });

  it("has no page of its own while the server has not got this part, and shows the students instead", async () => {
    answers.fb_my_classes = [{ id: "c-1", key: "aaaaaaaa", name: "8A", code: "K7M2QP", students: [{ id: "s-1", name: "Minh An", username: "an8a" }] }];
    open("bai-lam");
    expect(await screen.findByText("Minh An")).toBeTruthy();
    expect(screen.queryByRole("tab", { name: /Bài làm/ })).toBeNull();
    expect(screen.getByRole("tab", { name: /Học sinh/ }).getAttribute("aria-selected")).toBe("true");
    expect(asked("fb_class_works")).toEqual([]);
  });

  it("can be asked for again when the network fails", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An", 1)]);
    answers.fb_class_works = new Error("Không kết nối được máy chủ.");
    open("bai-lam");
    expect((await screen.findByRole("alert")).textContent).toContain("Không kết nối được máy chủ.");
    answers.fb_class_works = { total: 1, rows: [work(3)] };
    await press("Thử lại");
    expect(await screen.findByRole("button", { name: /^Mở bài của Minh An/ })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("a teacher's letters", () => {
  it("go to the whole class or to one student in it", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An")]);
    open("thu");
    fireEvent.change(await screen.findByLabelText("Lời thư"), { target: { value: "Chào các em" } });
    await press("Gửi thư");
    await waitFor(() => expect(asked("fb_letter_send")).toEqual([{ p_class: "c-1", p_student: null, p_body: "Chào các em" }]));
    expect(await screen.findByText("Đã gửi 1 em lớp 8A.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Gửi"), { target: { value: "s-1" } });
    fireEvent.change(screen.getByLabelText("Lời thư"), { target: { value: "Em làm tốt lắm" } });
    await press("Gửi thư");
    await waitFor(() => expect(asked("fb_letter_send").at(-1)).toEqual({ p_class: "c-1", p_student: "s-1", p_body: "Em làm tốt lắm" }));
  });

  it("wait until somebody is in the class", async () => {
    answers.fb_my_classes = coded([]);
    open("thu");
    expect(((await screen.findByRole("button", { name: "Gửi thư" })) as HTMLButtonElement).disabled).toBe(true);
  });

  it("ask for a name to sign with when the account has none", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An")]);
    open("thu", { ...teacher, name: "" });
    fireEvent.change(await screen.findByLabelText("Lời thư"), { target: { value: "Chào các em" } });
    await press("Gửi thư");
    expect(screen.getByRole("alert").textContent).toContain("họ và tên");
    expect(asked("fb_letter_send")).toEqual([]);
  });

  it("are listed with the class they went to", async () => {
    answers.fb_my_classes = coded([student("s-1", "Minh An")]);
    const letter = (id: string, of: string, to: string | null) => ({ id, class: of, to, body: `Lời ${id}`, at: "2026-12-24T03:00:00Z", opened: 1, readers: 2 });
    answers.fb_letters_sent = [letter("một", "8A", null), letter("hai", "9B", null), letter("ba", "8A", "Minh An")];
    open("thu");
    await screen.findByText("Lời một");
    expect(screen.getByText("Lời ba")).toBeTruthy();
    expect(screen.queryByText("Lời hai")).toBeNull();
    expect(screen.getByText(/1\/2 em đã mở/)).toBeTruthy();
  });
});
