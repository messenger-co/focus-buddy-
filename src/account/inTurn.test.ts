import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { inTurn, TOO_MANY } from "./inTurn";

const crowd = Object.assign(new Error("too many"), { code: TOO_MANY });
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("asks again only when the server has too many at once", async () => {
  const wrong = Object.assign(new Error("wrong"), { code: "invalid_credentials" });
  const work = vi.fn().mockRejectedValue(wrong);
  const waits = vi.fn();
  await expect(inTurn(work, waits, new AbortController().signal)).rejects.toBe(wrong);
  expect(work).toHaveBeenCalledTimes(1);
  expect(waits).not.toHaveBeenCalled();
});

it("waits 5 to 10 seconds between tries, and says what is wrong after 6 minutes", async () => {
  const at: number[] = [];
  const work = vi.fn(async () => {
    at.push(Date.now());
    throw crowd;
  });
  const start = Date.now();
  const line = inTurn(work, () => {}, new AbortController().signal);
  const end = expect(line).rejects.toBe(crowd);
  await vi.advanceTimersByTimeAsync(7 * 60_000);
  await end;
  const gaps = at.slice(1).map((time, i) => time - at[i]);
  expect(Math.min(...gaps)).toBeGreaterThanOrEqual(5_000);
  expect(Math.max(...gaps)).toBeLessThanOrEqual(10_000);
  expect(at.at(-1)! - start).toBeGreaterThan(5.5 * 60_000);
  expect(at.at(-1)! - start).toBeLessThanOrEqual(6 * 60_000);
});

it("stops at once when somebody leaves the line", async () => {
  const work = vi.fn().mockRejectedValue(crowd);
  const leave = new AbortController();
  const end = expect(inTurn(work, () => {}, leave.signal)).rejects.toBe(crowd);
  await vi.advanceTimersByTimeAsync(100);
  leave.abort();
  await end;
  await vi.advanceTimersByTimeAsync(60_000);
  expect(work).toHaveBeenCalledTimes(1);
});
