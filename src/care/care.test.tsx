import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { ACCESSORIES } from "../data";
import { createDemoProgress, type Buddy } from "../state";
import { A_DAY, barOf, CARE_KEY, EACH, FLOOR, GAIN, growthOf, healthOf, LEVELS, moodOf, newCare, parseCare, spend, turnsLeft, type Care } from "./care";
import { CareBar, CareEarned, CareRow } from "./CareBar";
import CareCard from "./CareCard";
import CarePage from "./CarePage";
import { CareContext } from "./context";

const NOW = Date.parse("2026-12-28T12:00:00Z");
const DAY = 86_400_000;

describe("the bars", () => {
  it("sink a little every day, rise with a turn, and never go below a quarter or above the top", () => {
    let care = newCare(0, NOW);
    expect(barOf(care, "an", [], NOW)).toBe(60);
    expect(barOf(care, "an", [], NOW + 2 * DAY)).toBe(60 - 2 * A_DAY);
    expect(barOf(care, "an", [], NOW + 400 * DAY)).toBe(FLOOR);
    care = spend(care, "an", NOW + 400 * DAY);
    expect(barOf(care, "an", [], NOW + 400 * DAY)).toBe(FLOOR + GAIN);
    expect(barOf(care, "doc", [], NOW + 400 * DAY)).toBe(FLOOR);
    for (let i = 0; i < 5; i++) care = spend(care, "an", NOW + 400 * DAY);
    expect(barOf(care, "an", [], NOW + 400 * DAY)).toBe(100);
  });

  it("rise with every whole session by itself, all three of them", () => {
    const care = newCare(2, NOW);
    // The sessions from before the care began are part of where the bars start.
    const ends = [NOW - 3 * DAY, NOW - DAY];
    expect(healthOf(care, ends, NOW)).toBe(60);
    expect(healthOf(care, [...ends, NOW + 1000], NOW + 2000)).toBe(60 + EACH);
    expect(healthOf(spend(care, "doc", NOW + 1500), [...ends, NOW + 1000], NOW + 2000)).toBe(Math.round((60 * 3 + EACH * 3 + 100 - 60 - EACH) / 3));
  });

  it("stay well with three sessions a week, and get sleepy without any", () => {
    let care = newCare(0, NOW);
    const ends: number[] = [];
    for (let week = 0; week < 7; week++)
      for (const [i, day] of [1, 3, 5].entries()) {
        const at = NOW + (week * 7 + day) * DAY;
        ends.push(at);
        care = spend(care, (["an", "doc", "dao"] as const)[i], at + 60_000);
      }
    expect(moodOf(healthOf(care, ends, NOW + 49 * DAY))).not.toBe("sleepy");
    expect(moodOf(healthOf(newCare(0, NOW), [], NOW + 7 * DAY))).toBe("sleepy");
  });

  it("do not profit from a clock that was put forward", () => {
    expect(barOf(spend(newCare(3, NOW), "dao", NOW + 30 * DAY), "dao", [NOW + 30 * DAY], NOW)).toBe(60);
  });

  it("read nothing into what somebody else wrote there", () => {
    for (const raw of [null, "", "7", "{}", '{"since":1,"base":"x","count":0,"given":[]}']) expect(parseCare(raw)).toBeNull();
    const odd = parseCare(JSON.stringify({ since: NOW, base: 0, count: 0, given: [{ at: NOW, need: "an" }, { at: "x", need: "an" }, { at: NOW, need: "bay" }] }))!;
    expect([odd.given.length, odd.count]).toEqual([1, 1]);
  });
});

describe("the turns", () => {
  it("come from whole sessions, one each, with one or two to begin with", () => {
    expect([0, 1, 2, 30].map((whole) => turnsLeft(newCare(whole, NOW), whole))).toEqual([1, 1, 2, 2]);
    let care = newCare(30, NOW);
    care = spend(spend(care, "an", NOW), "doc", NOW);
    expect([30, 31, 34].map((whole) => turnsLeft(care, whole))).toEqual([0, 1, 4]);
    // Sessions that are gone, after a restored backup for example, do not make a debt.
    expect(turnsLeft(care, 3)).toBe(0);
  });
  it("are counted also when the list has forgotten the oldest", () => {
    let care: Care = newCare(0, NOW);
    for (let i = 0; i < 90; i++) care = spend(care, "an", NOW + i);
    expect([care.given.length, care.count, turnsLeft(care, 100)]).toEqual([60, 90, 11]);
  });
});

it("grows with sessions and never back, and every level brings something to wear and something for the room", () => {
  expect([0, 1, 2, 3, 14, 15, 65, 66, 300].map((whole) => growthOf(whole).level)).toEqual([1, 2, 2, 3, 5, 6, 11, 12, 12]);
  expect(growthOf(2)).toMatchObject({ next: { at: 3 }, share: 0.5 });
  expect(growthOf(99).next).toBeNull();
  expect(new Set(LEVELS.map((one) => one.wear)).size).toBe(ACCESSORIES.length);
  expect(LEVELS.slice(1).every((one) => one.thing)).toBe(true);
  expect([30, 41, 42, 71, 72].map(moodOf)).toEqual(["sleepy", "sleepy", "fine", "fine", "bright"]);
});

describe("what the student sees", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
  /** As many whole sessions as asked for, one a day, the last one just now. */
  const endsOf = (whole: number) => Array.from({ length: whole }, (_, i) => Date.now() - (whole - 1 - i) * DAY);
  const wrap = (whole: number, node: React.ReactNode) =>
    render(
      <MemoryRouter>
        <CareContext value={{ name: "Cáo Mây", ends: endsOf(whole) }}>{node}</CareContext>
      </MemoryRouter>,
    );
  const page = (whole: number, changes: object = {}) => {
    const savePreferences = vi.fn(async () => ({}));
    const progress = createDemoProgress();
    wrap(whole, <CarePage buddy={{ progress: { ...progress, profile: { ...progress.profile, ...changes } }, savePreferences } as unknown as Buddy} />);
    return savePreferences;
  };
  const value = (name: RegExp) => screen.getByRole("meter", { name }).getAttribute("aria-valuenow");
  const button = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

  it("gives a turn to one need, and none is left when they are used up", () => {
    vi.useFakeTimers({ now: NOW });
    page(0);
    expect(screen.getByText("Em còn 1 lượt chăm")).toBeTruthy();
    fireEvent.click(button("Đọc sách"));
    expect(screen.getByRole("status").textContent).toBe("Cáo Mây vừa đọc xong một trang.");
    expect([value(/Tò mò/), value(/No bụng/)]).toEqual(["94", "60"]);
    act(() => void vi.advanceTimersByTime(4000));
    expect(screen.getByText("Hết lượt chăm")).toBeTruthy();
    expect(button("Cho ăn").disabled).toBe(true);
    expect(JSON.parse(localStorage.getItem(CARE_KEY)!)).toMatchObject({ base: -1, count: 1 });
  });

  it("speaks of sleep and not of blame when nobody came for long", () => {
    localStorage.setItem(CARE_KEY, JSON.stringify({ ...newCare(0, Date.now() - 60 * DAY), count: 1 }));
    page(0);
    const words = document.body.textContent!;
    expect(words).toContain("đang ngái ngủ");
    expect(words).not.toMatch(/buồn|đói|ốm|bỏ rơi|quên|chết/);
  });

  it("lets Buddy wear what has been earned, and says what the next level brings", () => {
    const save = page(3);
    fireEvent.click(button("Kính tròn"));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ accessory: "glasses" }));
    expect(button(/Vương miện/).disabled).toBe(true);
    expect(screen.getByText(/Thêm 3 phiên trọn vẹn thì lên cấp 4: phòng có thêm đèn đứng, Cáo Mây có thêm mũ len/)).toBeTruthy();
  });

  it("leaves Buddy what it wore before there were levels", () => {
    page(0, { accessory: "crown" });
    expect([button(/Vương miện/).disabled, button(/Nơ xinh/).disabled]).toEqual([false, true]);
  });

  it("takes a decent name, and brings the old one back for an empty one", () => {
    const save = page(1);
    const rename = (to: string) => {
      fireEvent.change(screen.getByLabelText("Tên mới"), { target: { value: to } });
      fireEvent.click(button("Lưu"));
    };
    fireEvent.click(button("Đặt tên khác cho Cáo Mây"));
    rename("  Bông   Gòn ");
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ buddy_name: "Bông Gòn" }));
    rename("   ");
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ buddy_name: "" }));
  });

  it("says the same on the home page, in the bubble and under Buddy", () => {
    wrap(5, <><CareBar /><CareRow /><CareCard look={createDemoProgress().profile} /></>);
    expect(document.querySelector(".ca-bar")?.getAttribute("data-turn")).toBe("true");
    expect(screen.getByRole("link", { name: /Cáo Mây khỏe 60% Em có 2 lượt chăm/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Cáo Mây khỏe 60%" })).toBeTruthy();
    expect(screen.getAllByRole("meter")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Chăm Cáo Mây" })).toBeTruthy();
  });

  it("shows at the end of a session how much it has lifted Buddy, and a new level", () => {
    localStorage.setItem(CARE_KEY, JSON.stringify(newCare(4, Date.now() - 1000)));
    wrap(5, <CareEarned />);
    expect(screen.getByText("Cáo Mây khỏe lên 68%")).toBeTruthy();
    expect(document.querySelector<HTMLElement>(".ca-earned .ca-meter i")!.style.getPropertyValue("--was")).toBe("0.6");
    expect(screen.getByText("Em có 3 lượt chăm.")).toBeTruthy();
    cleanup();
    wrap(6, <CareEarned />);
    expect(screen.getByText("Cáo Mây lên cấp 4: có thêm mũ len, trong phòng có thêm đèn đứng.")).toBeTruthy();
  });
});
