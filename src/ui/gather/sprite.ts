import { seeded } from "./kernels";

/** One popped kernel, drawn once per variant and then stamped: soft lobes, no outlines. */
export function drawKernel(variant: number, size: number): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const random = seeded(variant * 131 + 17);
  const c = size / 2;
  const turn = random() * Math.PI * 2;
  // One big burst and a few smaller ones pushed out on uneven sides, as a real kernel pops.
  const lobes = [{ a: turn, d: 0.07, r: 0.235 }];
  const extra = 3 + (variant % 3);
  for (let i = 0; i < extra; i++)
    lobes.push({
      a: turn + 0.8 + (i / extra) * Math.PI * 1.9 + (random() - 0.5) * 0.7,
      d: 0.17 + random() * 0.09,
      r: 0.12 + random() * 0.085,
    });
  const at = (l: { a: number; d: number }) => [c + Math.cos(l.a) * l.d * size, c + Math.sin(l.a) * l.d * size] as const;
  const disc = (x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.fillStyle = "#e9bd74";
  for (const l of lobes) {
    const [x, y] = at(l);
    disc(x + size * 0.012, y + size * 0.022, l.r * size);
  }
  for (const l of lobes) {
    const [x, y] = at(l);
    const r = l.r * size * 0.95;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
    g.addColorStop(0, "#fffefa");
    g.addColorStop(0.55, "#fff6e0");
    g.addColorStop(0.86, "rgba(255, 233, 190, 0.92)");
    g.addColorStop(1, "rgba(250, 218, 156, 0.35)");
    ctx.fillStyle = g;
    disc(x, y, r);
  }
  // A fleck of the hull it popped from.
  const [hx, hy] = at(lobes[1]);
  ctx.fillStyle = "rgba(186, 118, 38, 0.5)";
  ctx.beginPath();
  ctx.ellipse((hx + c) / 2, (hy + c) / 2, size * 0.05, size * 0.024, turn, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}
