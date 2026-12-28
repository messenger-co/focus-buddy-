import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { primeAwake, useAwake, useStayAwake } from "./awake";

const Page = ({ on }: { on: boolean }) => {
  useStayAwake(on);
  return <p>{useAwake()}</p>;
};
const settle = () => act(async () => {});
const seen = (state: "visible" | "hidden") => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  return act(async () => void document.dispatchEvent(new Event("visibilitychange")));
};
/** A screen lock as browsers give it: it is gone as soon as the page is out of sight. */
const phone = () => {
  const locks: (EventTarget & { released: boolean; release: () => Promise<void> })[] = [];
  const request = vi.fn(async () => {
    const lock = Object.assign(new EventTarget(), { released: false, release: async () => {} });
    lock.release = async () => {
      if (lock.released) return;
      lock.released = true;
      lock.dispatchEvent(new Event("release"));
    };
    locks.push(lock);
    return lock;
  });
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { wakeLock: { request } }));
  return { locks, request };
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("keeps the screen on for as long as a session runs, and asks again when the page is back in sight", async () => {
  const { locks, request } = phone();
  const { rerender } = render(<Page on />);
  await settle();
  expect(screen.getByText("held")).toBeTruthy();
  await seen("hidden");
  await locks[0].release();
  expect(request).toHaveBeenCalledTimes(1);
  await seen("visible");
  expect(request).toHaveBeenCalledTimes(2);
  expect(screen.getByText("held")).toBeTruthy();
  rerender(<Page on={false} />);
  await settle();
  expect(locks[1].released).toBe(true);
  expect(screen.getByText("off")).toBeTruthy();
});

it("says so when the browser refuses, takes it back, or does not know how", async () => {
  const { locks, request } = phone();
  const view = render(<Page on />);
  await settle();
  await act(async () => locks[0].release());
  expect(screen.getByText("refused")).toBeTruthy();
  view.unmount();
  request.mockRejectedValue(new DOMException("battery", "NotAllowedError"));
  const next = render(<Page on />);
  await settle();
  expect(screen.getByText("refused")).toBeTruthy();
  next.unmount();
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { wakeLock: undefined }));
  render(<Page on />);
  await settle();
  expect(screen.getByText("refused")).toBeTruthy();
});

it("asks inside the press that starts a session, once, and lets go when nothing starts", async () => {
  const { locks, request } = phone();
  await act(async () => primeAwake());
  const view = render(<Page on />);
  await settle();
  expect(request).toHaveBeenCalledTimes(1);
  expect(screen.getByText("held")).toBeTruthy();
  view.unmount();
  await settle();
  expect(locks[0].released).toBe(true);
  vi.useFakeTimers();
  await act(async () => primeAwake());
  await act(() => vi.advanceTimersByTimeAsync(15_000));
  vi.useRealTimers();
  expect(locks[1].released).toBe(true);
});

it("gets the screen back at the next touch where only a press may ask, as in Safari", async () => {
  const { locks, request } = phone();
  render(<Page on />);
  await settle();
  await seen("hidden");
  await locks[0].release();
  request.mockRejectedValueOnce(new DOMException("no press", "NotAllowedError"));
  await seen("visible");
  expect(screen.getByText("refused")).toBeTruthy();
  await act(async () => void fireEvent.click(document.body));
  expect(screen.getByText("held")).toBeTruthy();
  expect(request).toHaveBeenCalledTimes(3);
});
