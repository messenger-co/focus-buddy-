import { act, renderHook } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { install, installed, useInstalling } from "./install";

afterEach(() => vi.unstubAllGlobals());

it("keeps the browser's offer until somebody presses the button", async () => {
  const hook = renderHook(() => useInstalling());
  expect(hook.result.current).toBe("no");
  const prompt = vi.fn(async () => {});
  const offer = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt });
  act(() => void window.dispatchEvent(offer));
  expect(offer.defaultPrevented).toBe(true);
  expect(hook.result.current).toBe("ready");
  await act(() => install());
  expect(prompt).toHaveBeenCalledTimes(1);
  expect(hook.result.current).toBe("no");
});

it("knows when the site was opened from the home screen", () => {
  expect(installed()).toBe(false);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("standalone") }));
  expect(installed()).toBe(true);
});

it("leads an address without the # to the same page", () => {
  const code = /<script>([\s\S]*?)<\/script>/.exec(readFileSync("public/404.html", "utf8"))![1];
  const goes = (hostname: string, pathname: string, search = "") => {
    const replace = vi.fn();
    new Function("location", code)({ hostname, pathname, search, replace });
    return replace.mock.calls[0][0];
  };
  expect(goes("messenger-co.github.io", "/focus-buddy-/xem-thu")).toBe("/focus-buddy-/#/xem-thu");
  expect(goes("messenger-co.github.io", "/focus-buddy-/thay-co", "?xem=thu")).toBe("/focus-buddy-/#/thay-co?xem=thu");
  expect(goes("example.org", "/vu-an")).toBe("/#/vu-an");
});

it("lists icons that are there", () => {
  const { icons, start_url } = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as { icons: { src: string }[]; start_url: string };
  for (const { src } of icons) expect(readFileSync(`public/${src}`).subarray(1, 4).toString()).toBe("PNG");
  expect(start_url).toBe("./#/");
});
