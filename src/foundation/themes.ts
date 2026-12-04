export const paletteLibrary = [
  ["meadow", "Đồng cỏ", 143, false],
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
 * The product's own palette: a deep forest green with warm neutral paper,
 * tuned by hand for the default light theme ("meadow") and the default dark
 * theme the dark-mode button switches to ("charcoal"). Other themes from the
 * theme studio are generated below.
 */
const RESEARCH_LIGHT = {
  "--study-ink": "hsl(156 38% 15%)",
  "--study-accent": "hsl(156 44% 24%)",
  "--study-accent-text": "hsl(156 44% 24%)",
  "--study-pale": "hsl(150 20% 94%)",
  "--study-mid": "hsl(150 18% 86%)",
  "--study-line": "hsl(40 13% 84%)",
  "--study-paper": "hsl(45 22% 96%)",
  "--study-card": "hsl(45 33% 99%)",
  "--panel": "hsl(45 33% 99%)",
  "--raised": "hsl(42 20% 95%)",
  "--text": "hsl(155 16% 12%)",
  "--subtext": "hsl(150 7% 31%)",
  "--quiet": "hsl(150 6% 38%)",
  "--highlight": "hsl(156 44% 24%)",
};
const RESEARCH_DARK = {
  "--study-ink": "hsl(42 18% 90%)",
  "--study-accent": "hsl(156 38% 32%)",
  "--study-accent-text": "hsl(150 36% 74%)",
  "--study-pale": "hsl(156 14% 15%)",
  "--study-mid": "hsl(156 14% 21%)",
  "--study-line": "hsl(150 6% 25%)",
  "--study-paper": "hsl(150 8% 8%)",
  "--study-card": "hsl(150 7% 11%)",
  "--panel": "hsl(150 7% 11%)",
  "--raised": "hsl(150 6% 14%)",
  "--text": "hsl(42 18% 92%)",
  "--subtext": "hsl(40 6% 73%)",
  "--quiet": "hsl(40 5% 68%)",
  "--highlight": "hsl(150 36% 74%)",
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
