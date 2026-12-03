import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BETA_EVENT,
  BETA_FEATURES,
  BETA_IDS,
  BETA_KEY,
  betaForPath,
  noBeta,
  readBeta,
  setBeta,
  writeBeta,
} from "./beta";

beforeEach(() => localStorage.clear());

describe("beta features (not for deployment)", () => {
  it("starts with every feature off and ignores unreadable or unknown values", () => {
    expect(Object.values(readBeta()).every((on) => on === false)).toBe(true);
    localStorage.setItem(BETA_KEY, "{broken");
    expect(readBeta()).toEqual(noBeta());
    localStorage.setItem(BETA_KEY, JSON.stringify({ games: "yes", music: true, unknown: true }));
    expect(readBeta()).toMatchObject({ games: false, music: true });
    expect(readBeta()).not.toHaveProperty("unknown");
  });

  it("saves switches on this device and tells open pages", () => {
    const heard = vi.fn();
    window.addEventListener(BETA_EVENT, heard);
    expect(setBeta("games", true)).toBe(true);
    expect(setBeta("tutorModes", true)).toBe(true);
    expect(readBeta()).toMatchObject({ games: true, tutorModes: true, music: false });
    expect(heard).toHaveBeenCalledTimes(2);
    writeBeta(noBeta());
    expect(JSON.parse(localStorage.getItem(BETA_KEY)!)).toEqual(noBeta());
    window.removeEventListener(BETA_EVENT, heard);
  });

  it("describes every switch and maps each beta page, sub-pages included", () => {
    expect(BETA_FEATURES.map((f) => f.id)).toEqual([...BETA_IDS]);
    for (const f of BETA_FEATURES) {
      expect(f.vi && f.en && f.hintVi && f.hintEn).toBeTruthy();
    }
    expect(betaForPath("/tro-choi/buddy-run")?.id).toBe("games");
    expect(betaForPath("/the-gioi-3d/phong")?.id).toBe("world3d");
    expect(betaForPath("/tap-trung")?.id).toBe("focusTimer");
    // The golden 20 minutes and the research pages are never beta.
    for (const path of ["/", "/tap-trung-vang", "/thu-thach", "/nghien-cuu", "/gioi-thieu-du-an", "/popcorn-detox", "/ba-nha-dong-hanh"])
      expect(betaForPath(path)).toBeNull();
  });
});
