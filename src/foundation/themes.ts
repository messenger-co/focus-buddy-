export const paletteLibrary = [
  ["meadow", "Đèn bàn", 244, false],
  ["tide", "Thủy triều", 182, false],
  ["dusk", "Chạng vạng", 277, false],
  ["minimal", "Tối giản sáng", 204, false],
  ["charcoal", "Tối giản tối", 218, true],
  ["pastel", "Mơ pastel", 275, false],
  ["cozy", "Góc học ấm áp", 28, false],
  ["forest", "Rừng xanh", 149, false],
  ["ocean", "Đại dương", 207, false],
  ["sakura", "Hoa anh đào", 340, false],
  ["midnight", "Tím nửa đêm", 266, true],
  ["neon", "Neon", 177, true],
  ["galaxy", "Dải ngân hà", 240, true],
  ["winter", "Tuyết đầu mùa", 198, false],
  ["autumn", "Cà phê mùa thu", 23, false],
  ["cocoa", "Cà phê ấm", 25, false],
  ["starlight", "Đêm sao dịu", 235, false],
  ["frost", "Băng tuyết", 191, false],
  ["sunrise", "Bình minh", 30, false],
  ["matcha", "Trà xanh dịu", 118, false],
  ["nord", "Đêm Bắc Cực", 212, true],
  ["espresso", "Cà phê đêm", 24, true],
] as const;
export type ThemeId = (typeof paletteLibrary)[number][0];
export function isDarkTheme(id: string): boolean {
  return Boolean(paletteLibrary.find((t) => t[0] === id)?.[3]);
}
/**
 * The product's own palette, taken from the campaign photos: a night-navy
 * desk, cool notebook paper with ô-li ruling, and the violet "mực tím" ink
 * Vietnamese students write with. It is tuned by hand for the default light
 * theme ("meadow", shown as "Đèn bàn") and the default dark theme the
 * dark-mode button switches to ("charcoal"). Other themes from the theme
 * studio are generated below.
 */
const RESEARCH_LIGHT = {
  "--study-ink": "hsl(225 41% 18%)",
  "--study-accent": "hsl(243 46% 42%)",
  "--study-accent-text": "hsl(243 46% 42%)",
  "--study-pale": "hsl(244 60% 95%)",
  "--study-mid": "hsl(246 57% 89%)",
  "--study-line": "hsl(230 31% 89%)",
  "--study-paper": "hsl(228 26% 96%)",
  "--study-card": "hsl(0 0% 100%)",
  "--panel": "hsl(0 0% 100%)",
  "--raised": "hsl(227 31% 94%)",
  "--text": "hsl(226 32% 15%)",
  "--subtext": "hsl(228 17% 35%)",
  "--quiet": "hsl(228 14% 43%)",
  "--highlight": "hsl(243 46% 42%)",
};
const RESEARCH_DARK = {
  "--study-ink": "hsl(230 32% 93%)",
  "--study-accent": "hsl(243 52% 56%)",
  "--study-accent-text": "hsl(244 77% 83%)",
  "--study-pale": "hsl(230 41% 20%)",
  "--study-mid": "hsl(231 37% 26%)",
  "--study-line": "hsl(227 32% 24%)",
  "--study-paper": "hsl(227 43% 10%)",
  "--study-card": "hsl(226 40% 14%)",
  "--panel": "hsl(226 40% 14%)",
  "--raised": "hsl(227 39% 18%)",
  "--text": "hsl(229 31% 93%)",
  "--subtext": "hsl(228 20% 75%)",
  "--quiet": "hsl(228 17% 67%)",
  "--highlight": "hsl(244 77% 83%)",
};

export function palette(id: string, accent: number | null = null) {
  if (accent === null && id === "meadow") return { ...RESEARCH_LIGHT };
  if (accent === null && id === "charcoal") return { ...RESEARCH_DARK };
  const [key, , h, dark] =
    paletteLibrary.find((t) => t[0] === id) ?? paletteLibrary[0];
  const s = key === "minimal" || key === "charcoal" ? 9 : 34;
  const neutralSat = key === "minimal" || key === "charcoal" ? 5 : 10;
  const color = (sat: number, light: number, hue = h as number) =>
    `hsl(${hue} ${Math.round(sat)}% ${light}%)`;
  const highlight = color(44, dark ? 76 : 30, accent ?? h);
  const studyAccent = color(
    accent === null ? Math.min(44, s + 8) : 44,
    dark ? 34 : 24,
    accent ?? h,
  );
  return {
    "--study-ink": color(Math.min(26, s), dark ? 92 : 16),
    "--study-accent": studyAccent,
    // Text and icons drawn in the accent colour. Light themes use the accent itself; dark themes
    // use the light highlight tint, because the 34 % accent is a fill shade that sits too close
    // to the dark surfaces to read as text.
    "--study-accent-text": dark ? highlight : studyAccent,
    "--study-pale": color(neutralSat + 4, dark ? 15 : 94),
    "--study-mid": color(neutralSat + 8, dark ? 21 : 88),
    "--study-line": color(neutralSat, dark ? 24 : 85),
    "--study-paper": color(neutralSat, dark ? 8 : 96),
    "--study-card": color(Math.max(4, neutralSat - 4), dark ? 12 : 99),
    "--panel": color(Math.max(4, neutralSat - 4), dark ? 12 : 99),
    "--raised": color(neutralSat, dark ? 15 : 95),
    "--text": color(neutralSat, dark ? 92 : 14),
    "--subtext": color(neutralSat, dark ? 72 : 36),
    "--quiet": color(neutralSat, dark ? 62 : 46),
    "--highlight": highlight,
  };
}
