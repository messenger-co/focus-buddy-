import { describe, expect, it } from "vitest";
import { courses, HEIGHT } from "./courses";
import { advance, islandX, newRun, STEP, stormY, withinPickupPath } from "./simulation";

const idle = { direction: 0, jump: false, lift: false };

// Mỗi mốc là một lần nhấn nhảy trên đường chạy sang phải, tính từ đầu chặng.
const jumpRoutes = [
  [128, 262, 397, 815, 1123, 1302],
  [378, 532, 671, 826, 1104, 1532],
  [212, 376, 1048, 1351, 1495],
  [199, 562, 1086, 1270, 1467, 1624],
  [305, 579, 731, 849, 1220, 1574, 1760, 1929, 2114],
  [173, 687, 893, 1066, 1293, 1497, 2022, 2196],
];

describe("Các chặng phiêu lưu", () => {
  courses.jump.forEach((course, index) => {
    it(`có thể chạy và nhảy đến cổng ở ${course.title}`, () => {
      const run = newRun(course);
      let nextJump = 0;
      const events = new Set<string>();
      for (let step = 0; step < 1500 && !run.finished; step++) {
        const jump = run.x >= jumpRoutes[index][nextJump];
        if (jump) nextJump++;
        for (const event of advance(course, run, {
          ...idle,
          direction: 1,
          jump,
        }))
          events.add(event);
      }
      expect(run.finished).toBe(true);
      expect(run.returns).toBe(0);
      expect([...events]).toEqual(
        expect.arrayContaining(["flag", "pickup", "spring", "win"]),
      );
      expect(advance(course, run, idle)).toEqual([]);
    });
  });

  for (const course of courses.glide) {
    it(`có thể lượn qua mọi vòng sáng ở ${course.title}`, () => {
      const run = newRun(course);
      const path = [{ x: run.x, y: run.y - 16 }, ...course.gems];
      let ring = 1;
      for (let step = 0; step < 2500 && !run.finished; step++) {
        const ahead = run.x + 18;
        while (ring < path.length - 1 && ahead > path[ring].x) ring++;
        const from = path[ring - 1],
          to = path[ring];
        const ratio = Math.min(1, (ahead - from.x) / (to.x - from.x));
        const target = from.y + (to.y - from.y) * ratio + 16;
        advance(course, run, { ...idle, lift: run.y + run.vy * 0.22 > target });
      }
      expect(run.finished).toBe(true);
      expect(run.collected.size).toBe(course.gems.length);
      expect(run.flagged).toBe(true);
      expect(run.returns).toBe(0);
    });
  }
});

describe("Điều khiển và va chạm", () => {
  it("cho nhảy hai lần trên không và nạp lại khi chạm đất", () => {
    const course = courses.jump[0],
      run = newRun(course);
    const jump = () => advance(course, run, { ...idle, jump: true });
    expect(jump()).toContain("jump");
    for (let i = 0; i < 15; i++) advance(course, run, idle);
    expect(jump()).toContain("jump");
    expect(jump()).not.toContain("jump");
    for (let i = 0; i < 180 && run.ground === null; i++)
      advance(course, run, idle);
    expect(run.ground).toBe(0);
    expect(jump()).toContain("jump");
  });

  it("đảo trôi mang bạn nhỏ theo, nấm bật ngay khi chạm mũ", () => {
    const c = courses.jump[0],
      r = newRun(c);
    const moving = c.islands.findIndex((i) => i.drift !== undefined),
      island = c.islands[moving];
    Object.assign(r, {
      x: islandX(island, 0) + 25,
      y: island.y,
      ground: moving,
    });
    for (let i = 0; i < 30; i++) advance(c, r, idle);
    expect(r.x - islandX(island, r.time)).toBeCloseTo(25);
    const spring = c.islands.find((i) => i.spring !== undefined)!;
    Object.assign(r, {
      x: spring.x + spring.spring!,
      y: spring.y - 18,
      vy: 140,
      ground: null,
    });
    expect(advance(c, r, idle)).toContain("spring");
    expect(r.y).toBeLessThan(spring.y);
    expect(r.vy).toBeLessThan(-300);
  });

  it("giữ tinh thể và hồi sinh ở cờ khi chạm gai, ván mới bắt đầu lại", () => {
    const c = courses.jump[0],
      r = newRun(c);
    Object.assign(r, { x: c.gems[0].x, y: c.gems[0].y + 16, ground: null });
    expect(advance(c, r, idle)).toContain("pickup");
    expect(advance(c, r, idle)).not.toContain("pickup");
    Object.assign(r, c.checkpoint, { ground: null, vy: 0 });
    expect(advance(c, r, idle)).toContain("flag");
    const hazard = c.islands.find((i) => i.thorns !== undefined)!;
    Object.assign(r, {
      x: hazard.x + hazard.thorns!,
      y: hazard.y,
      ground: null,
    });
    expect(advance(c, r, idle)).toContain("fall");
    expect(r.x).toBe(c.checkpoint.x);
    expect(r.collected.size).toBe(1);
    expect(newRun(c).collected.size).toBe(0);
  });

  it("phải hạ cánh ở cổng mới về đích", () => {
    const c = courses.jump[0],
      r = newRun(c);
    const last = c.islands.at(-1)!;
    Object.assign(r, { x: c.goal, y: last.y - 30, ground: null });
    expect(advance(c, r, idle)).not.toContain("win");
    for (let i = 0; i < 90 && !r.finished; i++) advance(c, r, idle);
    expect(r.finished).toBe(true);
  });

  it.each([true, false])(
    "giữ một độ điều khiển bay (giữ = %s) sẽ phải thử lại",
    (lift) => {
      const c = courses.glide[0],
        r = newRun(c);
      for (let i = 0; i < 200 && !r.returns; i++)
        advance(c, r, { ...idle, lift });
      expect(r.returns).toBe(1);
      expect(r.x).toBe(newRun(c).x);
      expect(r.finished).toBe(false);
    },
  );

  it("chạm mây giông sau cờ thì tiếp tục từ giữa chặng", () => {
    const c = courses.glide[0],
      r = newRun(c);
    Object.assign(r, { x: c.checkpoint.x, y: HEIGHT / 2 });
    expect(advance(c, r, idle)).toContain("flag");
    const cloud = c.storms.find((s) => s.x > c.checkpoint.x)!;
    Object.assign(r, {
      x: cloud.x,
      y: stormY(cloud.y, cloud.x, r.time + STEP) + 15,
    });
    expect(advance(c, r, idle)).toContain("fall");
    expect(r.x).toBe(c.checkpoint.x);
  });
});

// Replayable routes found by searching the real simulation: every star in a
// single run, no falls. Each letter holds the input for 4 frames
// (r/l = run right/left, s = stand, capital = press jump on the first frame).
const fullStarRoutes = [
  "2R13r2s2rRrR12r3lrRrR18rR6rR4r3l18rR17rRrR23r2R18rlL4rs2rs5lsrlsrRrR15rR13r3l2s12r",
  "R9r2lrlrslsrR2rR26rR16r2lrR17rR15rR25rR50rR7r2lsl2r2l2rRrR34r",
  "2R12rls2lrRrR14rlrRrR26rRrR13r3l2s3rR2rR29rR11r3lrsrRrR16r2R18rlLrlr4lslrs3rlslrRrR30rR10rls4l15r",
  "2R11rl2sl2rRrR15rRrR19rR6rR2rls4l41rR12rl2slrRrR8r2lr4l2rRrR9r2lrs2r2R18rLlS3ls3rls4rl3rRrR20rR14rR3rlrlsrls2ls2r2lrlrlRrR7r2lr4l2rlRrR26r",
  "R7r2lr2ls2rslrR2rR27rR6rlsrlslrlrs9r2R13r2lr3lrRrR28rR18rRrR17rR4rlLl2r2s36r2R11r2l2rlr2lrRrR28rR12rl2sl9r",
  "2R11r3s2lrRrR15rR12rR7r2sl2sl5rs2rR2rR27rR2r2sls2rlrsls2lrR12rR10r2sl2rl2r2srRrR15r2R6r9srRrR17rRrR20rR4r2sS2lsrlrlrs22r2R19rRr3lrl4r3s2l2srRrR29r",
];
const routeInput: Record<string, [number, boolean]> = {
  r: [1, false],
  R: [1, true],
  s: [0, false],
  S: [0, true],
  l: [-1, false],
  L: [-1, true],
};

describe("Mọi ngôi sao đều lấy được trong một lượt", () => {
  courses.jump.forEach((course, index) => {
    it(`${course.title}: thu đủ ${course.gems.length} tinh thể rồi về đích`, () => {
      const run = newRun(course);
      for (const [, count, key] of fullStarRoutes[index].matchAll(
        /(\d*)([rRsSlL])/g,
      )) {
        const [direction, jump] = routeInput[key];
        for (let repeat = 0; repeat < Number(count || 1); repeat++)
          for (let frame = 0; frame < 4 && !run.finished; frame++)
            advance(course, run, { direction, jump: jump && frame === 0, lift: false });
      }
      expect(run.collected.size).toBe(course.gems.length);
      expect(run.finished).toBe(true);
      expect(run.returns).toBe(0);
    });
  });
});

describe("Reliable gem collection at every frame rate", () => {
  it("collects a star when its artwork visibly overlaps Buddy", () => {
    const c = courses.jump[0], r = newRun(c);
    const gem = c.gems[0];
    Object.assign(r, { x: gem.x + 26, y: gem.y + 16, ground: null, vx: 0, vy: 0 });
    expect(advance(c, r, idle)).toContain("pickup");
    expect(r.collected.has(0)).toBe(true);
    expect(advance(c, r, idle)).not.toContain("pickup");
  });
  it("detects a moving Buddy sweeping across a star instead of tunnelling", () => {
    const gem = { x: 100, y: 100 };
    expect(withinPickupPath({ x: 70, y: 100 }, { x: 130, y: 100 }, gem, 22)).toBe(true);
    expect(withinPickupPath({ x: 70, y: 140 }, { x: 130, y: 140 }, gem, 22)).toBe(false);
    expect(withinPickupPath(gem, gem, gem, 22)).toBe(true);
  });
});
