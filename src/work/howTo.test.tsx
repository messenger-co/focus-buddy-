import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CHALLENGES } from "../challenges/challenges";
import { ShowingContext } from "../foundation/reader";
import { ANSWERS } from "../golden/answers";
import { GUIDES, OWN_TASK } from "../golden/guides";
import { findTask, TASK_BANK, textOf } from "../golden/taskBank";
import SessionDone from "./SessionDone";
import { Stuck } from "./HowTo";
import { fetchGuides } from "./useGuide";

beforeAll(fetchGuides);
afterEach(cleanup);
const lines = (id: string) => {
  const guide = GUIDES[id];
  return "hints" in guide ? [...guide.hints] : [guide.begin, guide.model, guide.stuck];
};
const numbers = (text: string): string[] => text.match(/\d+(?:[.,]\d+)?/g) ?? [];

describe("the guides", () => {
  it("cover every task: three parts each, or a hint for each of the five questions", () => {
    expect(Object.keys(GUIDES).sort()).toEqual(TASK_BANK.map((task) => task.id).sort());
    for (const task of TASK_BANK) {
      expect("hints" in GUIDES[task.id], task.id).toBe(Boolean(task.challengeId));
      expect(lines(task.id), task.id).toHaveLength(task.challengeId ? task.steps.length - 1 : 3);
      for (const line of lines(task.id)) {
        expect(line.length, `${task.id}: ${line}`).toBeGreaterThan(20);
        // Short enough to be read in passing, with the pen in the other hand.
        expect(line.length, `${task.id}: ${line}`).toBeLessThan(190);
      }
    }
    expect(new Set(TASK_BANK.flatMap((task) => lines(task.id))).size).toBe(TASK_BANK.flatMap((task) => lines(task.id)).length);
  });

  it("never give the answer away", () => {
    for (const [id, answer] of Object.entries(ANSWERS) as [string, readonly string[]][]) for (const line of lines(id)) for (const part of answer) expect(line.includes(part), `${id}: ${part}`).toBe(false);
    for (const scene of CHALLENGES)
      scene.questions.forEach((question, i) => {
        const known = numbers(`${scene.scenario} ${question.prompt}`);
        const result = numbers(question.rubric).filter((one) => Number(one.replace(",", ".")) > 9 && !known.includes(one));
        const hint = lines(`thu-thach-${scene.id}`)[i];
        // The child helpline is no answer to keep back: somebody may need it. Nor are the minutes of an hour.
        for (const one of result.filter((number) => !["111", "60"].includes(number))) expect(numbers(hint), `${scene.id} ${i + 1}`).not.toContain(one);
      });
  });
});

describe("whoever stops before the 20 minutes are over", () => {
  const stop = (id?: string) => {
    const again = vi.fn();
    render(
      <ShowingContext value={false}>
        <MemoryRouter>
          <SessionDone ended={{ title: "Việc của em", task: findTask(id), counted: false }} close={() => {}} again={again} />
        </MemoryRouter>
      </ShowingContext>,
    );
    return again;
  };

  it("reads how to do the task and can start over, but not the answer", () => {
    const again = stop("doc-bang-so-lieu");
    const guide = screen.getByRole("region", { name: "Cách làm bài này" });
    for (const step of findTask("doc-bang-so-lieu")!.steps) expect(guide.textContent).toContain(textOf(step));
    for (const name of ["Bắt đầu thế nào?", "Một dòng mẫu", "Khi bí"]) expect(within(guide).getByText(name)).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /^Đáp án/ })).toBeNull();
    fireEvent.click(within(guide).getByRole("button", { name: "Làm lại 20 phút" }));
    expect(again).toHaveBeenCalledTimes(1);
  });

  it("gets a hint for each question of a scenario, and help for a task of their own", () => {
    stop("thu-thach-hanh-tinh-xanh");
    const guide = screen.getByRole("region", { name: "Cách làm bài này" });
    expect(within(guide).getAllByRole("listitem")).toHaveLength(5);
    expect(guide.textContent).not.toContain("75");
    cleanup();
    stop();
    expect(screen.getByText("begin" in OWN_TASK ? OWN_TASK.begin : "")).toBeTruthy();
    expect(screen.queryByText(/Đáp án mở khi/)).toBeNull();
  });
});

it("waits closed under the clock while a session runs, with the numbers of the steps above it", () => {
  render(<Stuck task={findTask("thu-thach-hanh-tinh-xanh")} className="fc-steps" />);
  const box = screen.getByText("Em bí? Xem cách làm").closest("details")!;
  expect(box.open).toBe(false);
  expect(box.querySelector("ol")!.start).toBe(2);
});
