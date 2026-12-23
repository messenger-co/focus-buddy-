import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BEDTIME,
  clockFace,
  EVENING,
  isOver,
  lateBy,
  letSleep,
  longSpan,
  OPENED,
  show,
  timeNow,
  TRICKS,
  tricksLeft,
  tricksUsed,
  TURNS,
  type Night,
  type TrickId,
} from "./nam";
import NightFeed from "./NightFeed";
import NightFeedBand from "./NightFeedBand";

const play = (picks: readonly number[]) => picks.reduce<Night>((night, pick, i) => show(night, TURNS[i].clips[pick]), EVENING);

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe("Nam's evening", () => {
  it("offers three different tricks each time, and each trick equally often", () => {
    expect(TURNS).toHaveLength(6);
    const often = new Map<TrickId, number>();
    for (const { clips } of TURNS) {
      expect(new Set(clips.map((clip) => clip.trick)).size).toBe(3);
      for (const { trick } of clips) often.set(trick, (often.get(trick) ?? 0) + 1);
    }
    expect([...often.keys()].sort()).toEqual(Object.keys(TRICKS).sort());
    expect([...often.values()]).toEqual([3, 3, 3, 3, 3, 3]);
    expect(new Set(TURNS.flatMap(({ clips }) => clips.map((clip) => clip.art))).size).toBe(18);
  });

  it("is past bedtime after two clips, and stays within the evening on the strip, whatever is picked", () => {
    const span = (which: (...minutes: number[]) => number) => TURNS.map(({ clips }) => which(...clips.map((clip) => clip.minutes)));
    const sum = (minutes: number[]) => minutes.reduce((a, b) => a + b, OPENED);
    // Nam's third thought is that it is past ten already.
    expect(sum(span(Math.min).slice(0, 2))).toBeGreaterThan(BEDTIME);
    expect(sum(span(Math.max))).toBeLessThan(24 * 60);
  });

  it("counts the minutes, ends after the last clip or when Nam may sleep, and then changes no more", () => {
    const whole = play([0, 1, 2, 0, 1, 2]);
    expect(isOver(whole)).toBe(true);
    expect(timeNow(whole)).toBe(OPENED + 12 + 12 + 17 + 22 + 24 + 32);
    expect(lateBy(whole)).toBe(timeNow(whole) - BEDTIME);
    expect(show(whole, TURNS[0].clips[0])).toBe(whole);
    expect(letSleep(whole)).toBe(whole);
    const early = letSleep(play([2]));
    expect(isOver(early)).toBe(true);
    expect(lateBy(early)).toBe(0);
    expect(show(early, TURNS[1].clips[0])).toBe(early);
    expect(EVENING.picks).toHaveLength(0);
  });

  it("writes times and spans the way a clock and a person do", () => {
    expect([OPENED, BEDTIME, 23 * 60 + 5].map(clockFace)).toEqual(["21:40", "22:00", "23:05"]);
    expect([0, 48, 60, 101].map(longSpan)).toEqual(["0 phút", "48 phút", "1 giờ", "1 giờ 41 phút"]);
  });

  it("gathers the clips behind each trick, first used first", () => {
    const night = play([0, 2, 1]);
    expect(tricksUsed(night).map(({ trick, clips }) => [trick, clips.length])).toEqual([
      ["taste", 2],
      ["next", 1],
    ]);
    expect(tricksLeft(night).sort()).toEqual(["cliff", "friends", "hearts", "streak"]);
  });
});

describe("one evening as the feed", () => {
  const open = () =>
    render(
      <MemoryRouter>
        <NightFeed />
      </MemoryRouter>,
    );
  const begin = () => fireEvent.click(screen.getByRole("button", { name: "Bắt đầu lúc 21:40" }));
  const pick = (title: string) => fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${title}`) }));

  it("plays through six clips, then names the tricks and how to undo each", () => {
    open();
    expect(screen.getByText(/Nam là nhân vật tưởng tượng, app không lưu lựa chọn của em/)).toBeTruthy();
    begin();
    for (const [i, title] of ["Cú đá phạt", "Chiếc hộp", "Đoạn sau chạy", "Đội Nam thích", "Có người khen", "Còn 15 phút"].entries()) {
      const question = screen.getByRole("heading", { name: `Đoạn ${i + 1} trong 6: cho Nam xem gì?` });
      expect(document.activeElement).toBe(question);
      expect(within(screen.getByRole("list", { name: "" })).getAllByRole("button")).toHaveLength(3);
      pick(title);
    }
    // 12 + 13 + 18 + 25 + 24 + 32 minutes after 21:40.
    expect(screen.getByRole("heading", { name: "Nam ngủ quên lúc 23:44, muộn 1 giờ 44 phút" })).toBe(document.activeElement);
    expect([...document.querySelectorAll("[data-clock]")].map((clock) => clock.textContent)).toEqual(["23:44"]);
    fireEvent.click(screen.getByRole("button", { name: "Xem chiêu em vừa dùng" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Em vừa dùng 5 chiêu" }));
    expect(screen.getByText("Em đã chọn: “Cú đá phạt từ giữa sân”, “Đội Nam thích ghi bàn”.")).toBeTruthy();
    // The one trick that was not used is there too, without a pick.
    expect(screen.getByRole("heading", { name: "Chiêu em chưa dùng tới" })).toBeTruthy();
    for (const { name, undo } of Object.values(TRICKS)) {
      expect(screen.getByRole("heading", { name })).toBeTruthy();
      expect(screen.getByText(undo)).toBeTruthy();
    }
    expect(screen.getAllByText(/^Em đã chọn/)).toHaveLength(5);
    expect(screen.getByRole("link", { name: "Cất máy, học 20 phút" }).getAttribute("href")).toBe("/tap-trung-vang");
    expect(localStorage).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Chơi lại" }));
    expect(screen.getByRole("heading", { name: "Đoạn 1 trong 6: cho Nam xem gì?" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Em vừa dùng 5 chiêu" })).toBeNull();
  });

  it("lets Nam sleep at any time, which a real feed does not", () => {
    open();
    begin();
    fireEvent.click(screen.getByRole("button", { name: "Cho Nam đi ngủ" }));
    expect(screen.getByRole("heading", { name: "Nam ngủ lúc 21:40, trước giờ đã định" })).toBeTruthy();
    expect(screen.getByText("Trên máy của em, người bấm nút đó là em.")).toBeTruthy();
    // No trick used: all six are explained.
    expect(screen.getByRole("heading", { name: "Sáu chiêu bảng tin hay dùng" })).toBeTruthy();
    expect(screen.queryByText(/^Em đã chọn/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Chơi lại" }));
    pick("Năm đoạn");
    pick("Pha cứu thua");
    fireEvent.click(screen.getByRole("button", { name: "Cho Nam đi ngủ" }));
    expect(screen.getByRole("heading", { name: "Nam ngủ lúc 22:08, muộn 8 phút" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Em vừa dùng 2 chiêu" })).toBeTruthy();
  });

  it("says that it is a story, and what it is based on", () => {
    open();
    expect(screen.getByText(/là chuyện kể để em hình dung, không phải số đo/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Montag và các cộng sự (2019)" }).getAttribute("href")).toBe(
      "https://doi.org/10.3390/ijerph16142612",
    );
  });

  it("invites from other pages", () => {
    render(
      <MemoryRouter>
        <NightFeedBand />
      </MemoryRouter>,
    );
    const band = screen.getByRole("region", { name: "Vì sao mình cứ lướt mãi?" });
    expect(within(band).getByRole("link", { name: "Thử làm bảng tin" }).getAttribute("href")).toBe("/mot-dem-lam-bang-tin");
    // Without motion the picture stands still at one moment of the evening.
    expect(band.querySelector("[data-clock]")?.textContent).toBe("22:22");
  });
});
