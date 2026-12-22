/**
 * The boat of "90 giây với cơn muốn lướt": a student sits still in it, a lamp
 * hangs over the bow. Drawn once and then stamped on the water. All places are in
 * a drawing 132 wide and 92 high, with the bow on the right.
 */
export const BOAT = {
  width: 132,
  height: 92,
  /** How far down the hull the water comes. */
  water: 73,
  /** The middle of the lamp. */
  lamp: [115, 33],
} as const;

/** The near side of the hull, and what is seen of its inside. The letter's boat has the same ones. */
export const HULL = "M7 57C27 67 45 69 66 69C90 69 111 65 127 51C122 67 109 81 92 83H37C22 82 11 71 7 57Z";
export const INSIDE = "M7 57C28 60 46 61 66 61C90 61 111 58 127 51C111 65 90 69 66 69C45 69 27 67 7 57Z";

export function drawBoat(width: number): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  const scale = width / BOAT.width;
  canvas.width = Math.round(width);
  canvas.height = Math.round(BOAT.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  /** Colours from left to right, or from top to bottom. */
  const shade = (from: number, to: number, colours: readonly string[], down = false) => {
    const g = down ? ctx.createLinearGradient(0, from, 0, to) : ctx.createLinearGradient(from, 0, to, 0);
    colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
    return g;
  };
  const fill = (d: string, paint: string | CanvasGradient) => {
    ctx.fillStyle = paint;
    ctx.fill(new Path2D(d));
  };
  const line = (d: string, paint: string | CanvasGradient, wide: number) => {
    ctx.strokeStyle = paint;
    ctx.lineWidth = wide;
    ctx.stroke(new Path2D(d));
  };
  const disc = (x: number, y: number, r: number, paint: string | CanvasGradient) => {
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  // Inside of the boat, lit from the bow.
  fill(INSIDE, shade(7, 127, ["#2c1609", "#6b3a16", "#d18a3e"]));

  // The pole and the lamp.
  line("M105 66C107 50 105 34 107 26C108 21 114 21 115 25", "#3b1e0b", 3);
  line("M106 60C107.500 48 106 34 107.500 27", "#a9682f", 1);
  fill("M110.500 28h9l1.200 2.200h-11.400Z", "#2b1507");
  fill("M109.800 30.200h10.400l1 8.600c.1 1.200-.7 2-1.900 2h-8.600c-1.200 0-2-.8-1.900-2Z", shade(29, 42, ["#fff6d2", "#ffd873", "#ffab2e"], true));
  line("M115 30.500v10M111.400 35.500h7.200", "rgb(150 84 14 / 0.38)", 0.8);
  fill("M110.500 40.500h9l-1 2.200h-7Z", "#2b1507");

  // The student, facing the way the boat goes.
  fill("M48 69C47 62 50 58 57 58H76C83 58 86 61 86 66V70H48Z", shade(48, 88, ["#0d1f44", "#23407f"]));
  fill("M46 65C45 50 49 41 57 41C65 41 69 47 69 56L70 65Z", shade(45, 70, ["#a9c4c9", "#eef6f2", "#fffdf4"]));
  line("M60 47C64 53 70 57 77 58.500", shade(58, 78, ["#c6dad9", "#fffdf4"]), 6.4);
  disc(79, 58.8, 3.2, "#f3bf92");
  fill("M53 42.500C57 45.500 62 45.500 65.500 42L67 46.500L59.500 52L52 46.500Z", shade(51, 68, ["#a3301b", "#e4502f"]));
  fill("M58 49L61.500 49.500L60.500 58L56.500 56.500Z", "#c93d22");
  fill("M56 36H64V43C61.500 45 58.500 45 56 43Z", "#dc9f6f");
  disc(60.5, 30.5, 10, shade(51, 71, ["#d99a69", "#f6c69c", "#ffd9b2"]));
  fill(
    "M50.200 33.500C47.500 21.500 55 17.200 62 18C68.800 18.700 72.400 23.500 71 28.300C66.500 28.800 62.500 27 60.300 24.800C60.400 29 58.800 31.500 56.800 32.300C56.500 36 54.500 39.500 52.600 40.300C51 38.500 50.400 36 50.200 33.500Z",
    shade(48, 72, ["#120b0a", "#3a241a"]),
  );
  line("M64.600 31.400q1.700 1.500 3.500 .1", "#5b3420", 1.1);
  line("M65.500 36.200q1.600 .9 3 .1", "#a65f3a", 1);

  // The near side hides the knees.
  fill(HULL, shade(56, 84, ["#b5722f", "#7d4619", "#3c1e0a"], true));
  line("M7 57C27 67 45 69 66 69C90 69 111 65 127 51", shade(7, 127, ["#8a5220", "#e2a457", "#ffe0a1"]), 2.4);
  line("M14 66C32 74 48 75.500 66 75.500C88 75.500 106 73 119 65", "rgb(35 15 3 / 0.42)", 1.4);
  line("M15 67.600C33 75.500 49 77 66 77C88 77 106 74.500 118 67", "rgb(255 214 150 / 0.2)", 1);
  return canvas;
}
