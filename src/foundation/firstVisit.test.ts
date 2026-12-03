import { beforeEach, describe, expect, it } from "vitest";
import { LANDING_ROUTE, VISITED_KEY, landingHash, takeFirstVisit } from "./firstVisit";

describe("first visit landing", () => {
  beforeEach(() => localStorage.clear());

  it("is true once for a fresh browser, then false", () => {
    expect(takeFirstVisit()).toBe(true);
    expect(localStorage.getItem(VISITED_KEY)).toBe("1");
    expect(takeFirstVisit()).toBe(false);
  });

  it("treats saved app data as a returning visitor", () => {
    localStorage.setItem("focus-buddy-research-v1", "{}");
    expect(takeFirstVisit()).toBe(false);
  });

  it("only redirects the home page", () => {
    expect(landingHash("", true)).toBe(`#${LANDING_ROUTE}`);
    expect(landingHash("#/", true)).toBe(`#${LANDING_ROUTE}`);
    expect(landingHash("#/tap-trung-vang", true)).toBeNull();
    expect(landingHash("#/", false)).toBeNull();
  });

  it("never redirects when storage is unavailable", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
    } as unknown as Storage;
    expect(takeFirstVisit(broken)).toBe(false);
  });
});
