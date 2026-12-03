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
  const s = key === "minimal" || key === "charcoal" ? 9 : 35;
  const color = (sat: number, light: number, hue = h as number) =>
    `hsl(${hue} ${sat}% ${light}%)`;
  const highlight = color(48, dark ? 76 : 32, accent ?? h);
  const studyAccent = color(
    accent === null ? s + 5 : 46,
    dark ? 35 : 32,
    accent ?? h,
  );
  return {
    "--study-ink": color(s, dark ? 88 : 21),
    "--study-accent": studyAccent,
    // Text and icons drawn in the accent colour. Light themes use the accent itself; dark themes
    // use the light highlight tint, because the 35 % accent is a fill shade that sits too close
    // to the dark surfaces to read as text.
    "--study-accent-text": dark ? highlight : studyAccent,
    "--study-pale": color(s, dark ? 18 : 95),
    "--study-mid": color(s + 3, dark ? 24 : 86),
    "--study-line": color(s / 1.8, dark ? 33 : 83),
    "--study-paper": color(s / 1.7, dark ? 10 : 97),
    "--study-card": color(s / 1.6, dark ? 14 : 99),
    "--panel": color(s / 1.6, dark ? 14 : 99),
    "--raised": color(s / 1.7, dark ? 19 : 96),
    "--text": color(s / 1.5, dark ? 91 : 18),
    "--subtext": color(s / 2, dark ? 77 : 33),
    "--quiet": color(s / 2, dark ? 72 : 39),
    "--highlight": highlight,
  };
}
