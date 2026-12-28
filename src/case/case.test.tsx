import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ShowingContext } from "../foundation/reader";
import { findTask, TASK_BANK } from "../golden/taskBank";
import { PICTURED } from "../golden/TaskArt";
import type { FocusSession } from "../state";
import CaseEnd from "./CaseEnd";
import CasePage from "./CasePage";
import { CaseContext, caseDone } from "./done";
import { BOAT, CASE_TASKS, EPISODES, LETTER, LOANS, LOCK, MOVES, PAIRS, PLACES, PLAIN, POND, SHIFT, shifted, SIZE, TRIES, WAYS, wordAt } from "./episodes";
import { isPart } from "./path";
import { CASE_KEY } from "./useCase";

const orders = <T,>(list: readonly T[]): T[][] => (list.length < 2 ? [[...list]] : list.flatMap((one, i) => orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [one, ...rest])));
const rightOf = (no: number) => EPISODES[no - 1].asks.map((ask) => ask.right);

describe("every puzzle has exactly one answer, and it is the one the story goes on with", () => {
  it("1: four friends, four places, four things", () => {
    const friends = ["An", "Vy", "Khôi", "Thảo"];
    const found = orders(["sân", "thư viện", "hội trường", "gác"]).flatMap((places) =>
      orders(["đèn pin", "máy ảnh", "cuộn dây", "quyển sổ"]).flatMap((things) => {
        const place = (who: string) => places[friends.indexOf(who)];
        const thing = (who: string) => things[friends.indexOf(who)];
        const holds = (what: string) => friends[things.indexOf(what)];
        const at = (where: string) => friends[places.indexOf(where)];
        const fits =
          place(holds("cuộn dây")) !== "gác" &&
          !["đèn pin", "máy ảnh"].includes(thing("Thảo")) &&
          thing(at("sân")) === "máy ảnh" &&
          at("sân") !== "Vy" &&
          place(holds("quyển sổ")) === "thư viện" &&
          place("Thảo") !== "hội trường" &&
          thing("An") !== "cuộn dây" &&
          thing("Vy") !== "cuộn dây";
        return fits ? [[at("gác"), thing(at("gác"))]] : [];
      }),
    );
    expect(found).toEqual([rightOf(1)]);
    expect((EPISODES[0].sheet as unknown as { clues: string[] }).clues).toHaveLength(7);
  });

  it("2: the letters come back when they go back four places", () => {
    const { rows } = EPISODES[1].sheet as unknown as { rows: string[] };
    expect(rows.map((row) => shifted(row, -SHIFT)).join(" ")).toBe(PLAIN);
    expect(rows.join(" ")).not.toContain("BIA");
    const plain = EPISODES[1].solution[2].replace("Thêm dấu: ", "").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toUpperCase().replace(/[^A-Z ]/g, "");
    expect(plain).toBe(PLAIN);
  });

  it("3: one loan stands in the way of the others", () => {
    const day = ([d, m]: readonly [number, number]) => Date.UTC(1986, m - 1, d);
    const clash = (list: typeof LOANS) => list.some((a, i) => list.some((b, j) => i < j && day(a[1]) <= day(b[2]) && day(b[1]) <= day(a[2])));
    const wrong = LOANS.filter((one) => !clash(LOANS.filter((other) => other !== one)));
    expect(wrong.map(([name, , [d, m]]) => [name, `${d}/${m}`])).toEqual([rightOf(3)]);
  });

  it("4: one direction leads to a place by the rules", () => {
    const pond = new Set(POND.map(String));
    const ends = Object.keys(WAYS).flatMap((lost) => {
      let [x, y] = PLACES["cột cờ"];
      for (const [way, by] of MOVES)
        for (let i = 0; i < by; i++) {
          x += WAYS[way ?? lost][0];
          y += WAYS[way ?? lost][1];
          if (x < 1 || y < 1 || x > SIZE || y > SIZE || pond.has(String([x, y]))) return [];
        }
      const place = Object.keys(PLACES).find((name) => String(PLACES[name]) === String([x, y]));
      return place ? [[lost, place]] : [];
    });
    expect(ends).toEqual([rightOf(4)]);
  });

  it("5: one code fits all five tries", () => {
    const fits = Array.from({ length: 10_000 }, (_, n) => String(n).padStart(4, "0")).filter(
      (code) =>
        new Set(code).size === 4 &&
        TRIES.every(([tried, place, elsewhere]) => {
          const same = [...tried].filter((digit, i) => code[i] === digit).length;
          return same === place && [...tried].filter((digit) => code.includes(digit)).length - same === elsewhere;
        }),
    );
    expect(fits).toEqual([LOCK]);
    expect(rightOf(5)).toEqual([LOCK]);
  });

  it("6: exactly one of the five remembers wrongly, in one order only", () => {
    const found = orders(BOAT).flatMap((order) => {
      const at = (who: string) => order.indexOf(who as (typeof BOAT)[number]) + 1;
      const true_ = [at("Bình") === at("Lan") + 1, at("Cúc") > at("Hòa"), at("Dũng") === at("Cúc") + 1, at("Hòa") === 3, at("Lan") === 1];
      return true_.filter((one) => !one).length === 1 ? [[order[4], BOAT[true_.indexOf(false)]]] : [];
    });
    expect(found).toEqual([rightOf(6)]);
  });

  it("7: the pairs give a sentence once the lock is taken off", () => {
    const words = PAIRS.map(([line, count], i) => wordAt([line, count - Number(LOCK[i % 4])]));
    expect(words.join(" ")).toBe("Sơn ở lại giữ chuông đợi đủ các bạn về");
    expect(EPISODES[6].solution.at(-1)).toContain(words.join(" "));
    expect(LETTER).toHaveLength(8);
  });
});

describe("the parts as tasks", () => {
  it("stand beside the 100 and have all that a task needs", () => {
    expect(TASK_BANK).toHaveLength(100);
    for (const [i, task] of CASE_TASKS.entries()) {
      expect([task.id, isPart(task.id), findTask(task.id), PICTURED.has(task.id)]).toEqual([`vu-an-${i + 1}`, true, task, true]);
      const { asks, guide, solution, after, story } = EPISODES[i];
      expect(asks.every((ask) => !("options" in ask) || ask.options.filter((one) => one === ask.right).length === 1)).toBe(true);
      expect("begin" in guide && solution.length > 1 && after.length > 1 && story.length > 1).toBe(true);
    }
    expect(isPart("vu-an-8") || isPart(null)).toBe(false);
  });
  const session = (task: string, status: FocusSession["status"]) => ({ id: task + status, task_id: `mission:${task}`, status, started_at: "", ends_at: "" }) as FocusSession;
  it("are done with a whole session, not with one that was broken off", () => {
    expect([...caseDone([session("vu-an-1", "completed"), session("vu-an-2", "cancelled"), session("doc-y-chinh", "completed")])]).toEqual(["vu-an-1"]);
  });
});

describe("the page", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);
  const show = (done: string[], teaching = false) =>
    render(
      <MemoryRouter>
        <ShowingContext value={teaching}>
          <CaseContext value={new Set(done)}>
            <CasePage />
          </CaseContext>
        </ShowingContext>
      </MemoryRouter>,
    );
  const files = () => within(screen.getByRole("list", { name: "Bảy tập" })).getAllByRole("button");

  it("opens one part after the other, and says what a shut one waits for", () => {
    show([]);
    expect(files().map((one) => one.dataset.state)).toEqual(["open", ...Array(6).fill("shut")]);
    fireEvent.click(files()[2]);
    expect(screen.getByRole("status").textContent).toBe("Tập 3 mở khi em làm xong tập 2.");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(EPISODES[0].title);
    // The answer of a part waits for its 20 minutes.
    expect(screen.queryByText("Xem lời giải")).toBeNull();
    cleanup();
    show(["vu-an-1"]);
    expect(files().map((one) => one.dataset.state).slice(0, 3)).toEqual(["done", "open", "shut"]);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(EPISODES[1].title);
    cleanup();
    show([], true);
    expect(files().every((one) => one.dataset.state === "open")).toBe(true);
  });

  it("has a sheet for the printer that gives nothing away", () => {
    show([], true);
    const paper = document.querySelector(".vk-paper")!;
    expect(paper.textContent).toContain("Họ và tên");
    expect(paper.textContent).toContain(EPISODES[0].question);
    expect(paper.querySelectorAll("ol:not(.vk-clues) > li")).toHaveLength(4);
    expect(paper.textContent).not.toContain(EPISODES[0].solution[3]);
    expect(paper.textContent).not.toContain(EPISODES[0].guide && "begin" in EPISODES[0].guide ? EPISODES[0].guide.begin : "");
  });

  it("compares what was found, tells which half fits, and keeps what was solved", () => {
    const end = () =>
      render(
        <MemoryRouter>
          <ShowingContext value={false}>
            <CaseEnd episode={EPISODES[0]} />
          </ShowingContext>
        </MemoryRouter>,
      );
    end();
    const [who, what] = EPISODES[0].asks.map((ask) => screen.getByLabelText(ask.label));
    fireEvent.click(screen.getByRole("button", { name: "So với hồ sơ" }));
    expect(screen.getByRole("alert").textContent).toContain("điền đủ");
    fireEvent.change(who, { target: { value: "Vy" } });
    fireEvent.change(what, { target: { value: "cuộn dây" } });
    fireEvent.click(screen.getByRole("button", { name: "So với hồ sơ" }));
    expect(screen.getByRole("alert").textContent).toContain("Đúng một phần");
    expect(localStorage.getItem(CASE_KEY)).toBeNull();
    fireEvent.change(what, { target: { value: "đèn pin" } });
    fireEvent.click(screen.getByRole("button", { name: "So với hồ sơ" }));
    expect(screen.getByText("Em đã tự giải đúng tập này.")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Tập 2/ })).toBeTruthy();
    cleanup();
    end();
    expect(screen.getByText("Em đã tự giải đúng tập này.")).toBeTruthy();
  });

  it("shows how it comes out to whoever would rather read it, without calling it solved", () => {
    render(
      <MemoryRouter>
        <ShowingContext value={false}>
          <CaseEnd episode={EPISODES[6]} />
        </ShowingContext>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Xem lời giải" }));
    expect(screen.getByText(/Tên thật của bác là Sơn/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Viết lá thư của chính em" })).toBeTruthy();
    expect(localStorage.getItem(CASE_KEY)).toBeNull();
  });
});
