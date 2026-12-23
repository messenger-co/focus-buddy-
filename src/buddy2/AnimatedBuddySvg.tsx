/**
 * Buddy 2.0 — character art and rig renderer.
 *
 * The character is drawn once as static SVG per species. Everything that moves is driven by
 * the deterministic rig in `./rig.ts`: this component steps the rig once per animation frame
 * and writes the result straight onto SVG `transform` and geometry attributes. Writing SVG
 * attributes (instead of CSS transforms) keeps every pivot exactly where the rig expects it,
 * so limbs, ears, tail and props stay attached in every pose.
 *
 * Compatibility: all 8 species, 6 accent colours, 10 base accessories and the buddy3
 * wardrobe (Garment, Headwear, Finishing, Glints, body dyes, textures, eye styles).
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef } from "react";
import { useReducedMotionConfig } from "motion/react";
import { onSlowClock } from "../foundation/slowClock";
import type { BuddyAccessory, CompanionColor, CompanionKind } from "../data";
import { useWardrobe, bodies } from "../buddy3/wardrobe";
import { Garment, Headwear, Finishing, Glints } from "../buddy3/Layers";
import {
  BOT_BADGE,
  BOT_BULB,
  BOT_BULB_LINES,
  BOT_BULB_PATH,
  BOT_FOOT,
  BOT_HAND,
  BOT_HEAD_PATH,
  BOT_LED,
  BOT_TRIM,
  BOT_VISOR_BOTTOM,
  BOT_VISOR_GLOSS_PATH,
  BOT_VISOR_PATH,
  BOT_VISOR_TOP,
} from "../buddy3/botArt";
import {
  ANATOMY,
  resolveBuddyPose,
  resolveFace,
  type ClosedEyeStyle,
} from "./poses";
import { BuddyRig, limbOutline, type RigFrame, type RigInput } from "./rig";
import {
  allowsOpenMouth,
  STATE_DEFAULT_EXPRESSION,
  type BuddyExpression,
  type BuddyState,
  type PointDirection,
} from "./stateMachine";

const ACCENTS: Record<
  CompanionColor,
  { light: string; dark: string; glow: string }
> = {
  mint: { light: "#C5DFC9", dark: "#79A88B", glow: "#E8F0E5" },
  lavender: { light: "#D5C8E7", dark: "#9E86BE", glow: "#F0EBF6" },
  peach: { light: "#F6C8B5", dark: "#D79079", glow: "#FCF0E8" },
  sky: { light: "#C3E0F5", dark: "#77A8D0", glow: "#EAF3FB" },
  sunshine: { light: "#F4E1A0", dark: "#C8A14C", glow: "#FBF5DE" },
  rose: { light: "#F3CDD9", dark: "#C87CA2", glow: "#FBEDF4" },
};

const SPECIES_SHADES: Record<CompanionKind, readonly [string, string]> = {
  bot: ["#FFFFFF", "#D3DCE6"],
  fox: ["#f7c48b", "#cb8455"],
  owl: ["#C9B69B", "#A99072"],
  cat: ["#DACFC3", "#BCAE9E"],
  rabbit: ["#FFF4E9", "#EEDFD9"],
  panda: ["#65746B", "#44534D"],
  dragon: ["#B7DDC0", "#76A591"],
  axolotl: ["#ffded1", "#db939a"],
  penguin: ["#83aebe", "#3c6476"],
};

const SPECIES_NAMES: Record<CompanionKind, string> = {
  bot: "Focus Buddy",
  fox: "Cáo Mây",
  owl: "Cú Mơ",
  cat: "Mèo Mít",
  rabbit: "Thỏ Bông",
  panda: "Gấu Trúc",
  dragon: "Rồng Đậu",
  axolotl: "Kỳ giông Đào",
  penguin: "Cánh Cụt Băng",
};

const INK = "#574447";

/** Face line and fill colours: warm ink on fur, glowing LED strokes on the robot's visor. */
interface FaceInk {
  line: string;
  soft: string;
  open: string;
  edge: string;
  tongue: string;
  gasp: string;
  snore: string;
  brow: string;
  lid: string;
}
const FUR_FACE: FaceInk = {
  line: "#4d3938",
  soft: "#5c4640",
  open: "#834849",
  edge: "#57403c",
  tongue: "#d97b84",
  gasp: "#7c4f4b",
  snore: "#8b625a",
  brow: "#5c4743",
  lid: INK,
};
const BOT_FACE: FaceInk = {
  line: BOT_LED,
  soft: BOT_LED,
  open: BOT_LED,
  edge: BOT_LED,
  tongue: "#1C8FA8",
  gasp: BOT_VISOR_BOTTOM,
  snore: BOT_LED,
  brow: BOT_LED,
  lid: BOT_LED,
};

/** Pear-shaped torso: narrow shoulders, soft wide hips, so the arms read as attached. */
const TORSO_PATH =
  "M160 180C187 180 204 193 208 211C212 228 213 245 203 254C190 264 130 264 117 254C107 245 108 228 112 211C116 193 133 180 160 180Z";

/** Fox head with fluffy cheek tufts and the matching cream face mask. */
const FOX_HEAD_PATH =
  "M87 131C87 94 116 76 160 78C204 76 233 94 233 131C233 146 236 157 243 166C233 168 227 172 222 177C211 187 189 192 160 192C131 192 109 187 98 177C93 172 87 168 77 166C84 157 87 146 87 131Z";
const FOX_MASK_PATH =
  "M87 135C108 132 133 141 160 164C187 141 212 132 233 135C234 148 237 158 243 166C233 168 227 172 222 177C211 187 189 192 160 192C131 192 109 187 98 177C93 172 87 168 77 166C83 158 86 148 87 135Z";

const PAPER_LEFT_PATH = "M0 -20H-22.5Q-26 -20 -26 -16.5V16.5Q-26 20 -22.5 20H0Z";
const PAPER_RIGHT_PATH = "M0 -20H22.5Q26 -20 26 -16.5V16.5Q26 20 22.5 20H0Z";

type Side = "left" | "right";
type Slot = "back" | "front";
const SIDES: readonly Side[] = ["left", "right"];
const SLOTS: readonly Slot[] = ["back", "front"];

// ---------------------------------------------------------------------------------------
// Colour helpers
// ---------------------------------------------------------------------------------------

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace("#", "");
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw.slice(0, 6);
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(rgb: [number, number, number]): string {
  return `#${rgb
    .map((v) =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function mixColor(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex([
    ca[0] + (cb[0] - ca[0]) * t,
    ca[1] + (cb[1] - ca[1]) * t,
    ca[2] + (cb[2] - ca[2]) * t,
  ]);
}

/** Negative amounts darken toward black, positive amounts lighten toward white. */
function shadeColor(hex: string, amount: number): string {
  return amount < 0
    ? mixColor(hex, "#000000", -amount)
    : mixColor(hex, "#ffffff", amount);
}

interface LimbPalette {
  arm: string;
  /** Soft edge drawn around the forearm and paw so the limb reads in front of the body. */
  armEdge: string;
  /** Lower-limb colour ("socks"/"mittens"), or null when the limb is one colour. */
  sock: string | null;
  /** Where the sock starts along the limb (0 = shoulder, 1 = paw). */
  sockFrom: number;
  sockEdge: string;
  paw: string;
  pawEdge: string;
  feet: string;
}

function limbPalette(
  kind: CompanionKind,
  shades: readonly [string, string],
  customBody: boolean,
): LimbPalette {
  const [c0, c1] = shades;
  const plain = (arm: string, paw: string, feet: string): LimbPalette => ({
    arm,
    armEdge: shadeColor(arm, -0.22),
    sock: null,
    sockFrom: 1,
    sockEdge: shadeColor(paw, -0.22),
    paw,
    pawEdge: shadeColor(paw === arm ? arm : mixColor(arm, paw, 0.5), -0.22),
    feet,
  });
  switch (kind) {
    case "bot":
      // White shell arms with slightly darker grey hands and feet, like the poster robot.
      return customBody
        ? plain(mixColor(c0, c1, 0.4), shadeColor(c1, -0.08), shadeColor(c1, -0.14))
        : plain(mixColor(c0, c1, 0.4), BOT_HAND, BOT_FOOT);
    case "fox": {
      const arm = mixColor(c0, c1, 0.5);
      const sock = shadeColor(c1, -0.22);
      const sockEdge = shadeColor(sock, -0.3);
      return {
        arm,
        armEdge: shadeColor(arm, -0.24),
        sock,
        sockFrom: 0.6,
        sockEdge,
        paw: sock,
        pawEdge: sockEdge,
        feet: sock,
      };
    }
    case "cat": {
      const arm = mixColor(c0, c1, 0.6);
      return {
        arm,
        armEdge: shadeColor(arm, -0.22),
        sock: "#F6F0E4",
        sockFrom: 0.72,
        sockEdge: "#c9b9a6",
        paw: "#F6F0E4",
        pawEdge: "#c9b9a6",
        feet: "#F1E8DA",
      };
    }
    case "rabbit":
      return plain(shadeColor(customBody ? c1 : "#EEDFD9", -0.07), "#FFF7EF", c1);
    case "panda": {
      const arm = customBody ? c1 : "#44534D";
      return { ...plain(arm, shadeColor(arm, -0.12), arm), armEdge: shadeColor(arm, -0.35), pawEdge: shadeColor(arm, -0.38) };
    }
    case "owl":
    case "penguin":
      return plain(c1, c1, "#DFA46F");
    case "axolotl":
      return plain(mixColor(c0, c1, 0.45), c0, c1);
    default:
      return plain(mixColor(c0, c1, 0.55), mixColor(c0, c1, 0.55), c1);
  }
}

/** Limb widths at the shoulder and wrist, and the mitten paw size (SVG units). */
const LIMB_W0 = 15;
const LIMB_W1 = 12.6;
const PAW_RX = 8;
const PAW_RY = 7.2;
const PAW_CY = 1.8;

// ---------------------------------------------------------------------------------------
// Frame application
// ---------------------------------------------------------------------------------------

interface Geometry {
  /** Where the sock colour starts along the limb, or null for one-colour limbs. */
  sockFrom: number | null;
  eyeX: number;
  eyeY: number;
  tailPivot: { x: number; y: number } | null;
  tailGain: number;
  earPivots: { left: { x: number; y: number }; right: { x: number; y: number } } | null;
  earGain: number;
}

type Writer = (el: Element | undefined, name: string, value: string) => void;

function createWriter(): Writer {
  const written = new WeakMap<Element, Map<string, string>>();
  return (el, name, value) => {
    if (!el) return;
    let record = written.get(el);
    if (!record) {
      record = new Map();
      written.set(el, record);
    }
    if (record.get(name) === value) return;
    record.set(name, value);
    el.setAttribute(name, value);
  };
}

const n2 = (v: number) => (Math.round(v * 100) / 100).toString();
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function applyFrame(f: RigFrame, els: Map<string, Element>, geo: Geometry, write: Writer): void {
  const el = (key: string) => els.get(key);

  write(
    el("root"),
    "data-paper-layer",
    f.paper.visible ? (f.paper.behind ? "back" : "front") : "none",
  );

  write(el("shadow"), "transform", `translate(160 269) scale(${n2(f.shadow.scaleX)} 1)`);
  write(el("shadow"), "opacity", n2(f.shadow.opacity));

  const { bodyPivot, headPivot } = ANATOMY;
  write(
    el("body"),
    "transform",
    `translate(${n2(bodyPivot.x + f.body.x)} ${n2(bodyPivot.y + f.body.y)}) rotate(${n2(f.body.rotate)}) scale(${n2(f.body.scaleX)} ${n2(f.body.scaleY)}) translate(${-bodyPivot.x} ${-bodyPivot.y})`,
  );
  write(
    el("head"),
    "transform",
    `translate(${n2(f.head.x)} ${n2(f.head.y)}) rotate(${n2(f.head.rotate)} ${headPivot.x} ${headPivot.y})`,
  );

  if (geo.tailPivot) {
    const p = geo.tailPivot;
    write(
      el("tail"),
      "transform",
      `translate(${p.x} ${p.y}) rotate(${n2(f.tail.rotate * geo.tailGain)}) scale(${n2(f.tail.scale)}) translate(${-p.x} ${-p.y})`,
    );
  }
  write(el("wings"), "transform", `scale(1 ${n2(1 + 0.14 * f.flutter)})`);

  if (geo.earPivots) {
    const { left, right } = geo.earPivots;
    write(el("ear-left"), "transform", `rotate(${n2(-f.ears.left * geo.earGain)} ${left.x} ${left.y})`);
    write(el("ear-right"), "transform", `rotate(${n2(f.ears.right * geo.earGain)} ${right.x} ${right.y})`);
  }

  // Forelimbs: one soft tapered limb per side, drawn in the back or front slot.
  for (const side of SIDES) {
    const arm = f.arms[side];
    const active: Slot = arm.behind ? "back" : "front";
    for (const slot of SLOTS) {
      const key = `arm-${side}-${slot}`;
      write(el(key), "display", slot === active ? "inline" : "none");
      if (slot !== active) continue;
      const outline = limbOutline(arm.shoulder, arm.elbow, arm.paw, 0, LIMB_W0, LIMB_W1);
      write(el(`${key}-limb-under`), "d", outline);
      write(el(`${key}-limb`), "d", outline);
      if (geo.sockFrom !== null) {
        const sock = limbOutline(arm.shoulder, arm.elbow, arm.paw, geo.sockFrom, LIMB_W0, LIMB_W1, 6);
        write(el(`${key}-sock-under`), "d", sock);
        write(el(`${key}-sock`), "d", sock);
      }
      const pawTransform = `translate(${n2(arm.paw.x)} ${n2(arm.paw.y)}) rotate(${n2(arm.pawRotate)})`;
      write(el(`${key}-paw-under`), "transform", pawTransform);
      write(el(`${key}-paw`), "transform", pawTransform);
    }
    // The limb fades in from the shoulder so it grows out of the body without a seam;
    // its edge only appears further down, around the forearm and paw.
    let dx = arm.paw.x - arm.shoulder.x;
    let dy = arm.paw.y - arm.shoulder.y;
    const len = Math.hypot(dx, dy);
    if (len < 16) {
      if (len < 0.001) {
        dx = 0;
        dy = 16;
      } else {
        dx *= 16 / len;
        dy *= 16 / len;
      }
    }
    for (const gradKey of [`fade-${side}`, `edge-${side}`]) {
      const grad = el(gradKey);
      write(grad, "x1", n2(arm.shoulder.x));
      write(grad, "y1", n2(arm.shoulder.y));
      write(grad, "x2", n2(arm.shoulder.x + dx));
      write(grad, "y2", n2(arm.shoulder.y + dy));
    }
  }

  // Study note.
  const paper = f.paper;
  for (const slot of SLOTS) {
    const key = `paper-${slot}`;
    const on = paper.visible && paper.behind === (slot === "back");
    write(el(key), "display", on ? "inline" : "none");
    if (!on) continue;
    write(
      el(key),
      "transform",
      `translate(${n2(paper.x)} ${n2(paper.y)}) rotate(${n2(paper.rotate)}) scale(${n2(paper.scale)})`,
    );
    write(el(key), "opacity", n2(paper.opacity));
    write(el(`${key}-inner`), "transform", `translate(${n2(paper.shift)} 0)`);
    write(el(`${key}-flap`), "transform", `scale(${n2(paper.flap)} 1)`);
    write(el(`${key}-flap-front`), "display", paper.flap >= 0 ? "inline" : "none");
    write(el(`${key}-flap-back`), "display", paper.flap < 0 ? "inline" : "none");
  }

  // Brows.
  write(
    el("brow-left"),
    "transform",
    `translate(${160 - geo.eyeX} ${n2(geo.eyeY - 17 + f.brows.leftY)}) rotate(${n2(f.brows.leftRot)})`,
  );
  write(
    el("brow-right"),
    "transform",
    `translate(${160 + geo.eyeX} ${n2(geo.eyeY - 17 + f.brows.rightY)}) rotate(${n2(f.brows.rightRot)})`,
  );

  // Eyes: lids are clip bands; the closed-eye drawing fades in for closed expressions.
  for (const side of SIDES) {
    const eye = f.eyes[side];
    const rx = 12 + 2.2 * eye.wide;
    const ry = 13.5 + 2.5 * eye.wide;
    const meet = ry * 0.42;
    const top = lerp(meet, -ry - 2, eye.open);
    const bottom = lerp(meet, ry + 2, clamp01(eye.open * 3));
    const clip = el(`eye-${side}-lid-clip`);
    write(clip, "x", n2(-rx - 3));
    write(clip, "width", n2(2 * rx + 6));
    write(clip, "y", n2(top));
    write(clip, "height", n2(Math.max(0, bottom - top)));
    write(el(`eye-${side}-sclera`), "rx", n2(rx));
    write(el(`eye-${side}-sclera`), "ry", n2(ry));
    write(el(`eye-${side}-sclera`), "stroke-width", n2(1.6 + 0.8 * eye.wide));
    write(el(`eye-${side}-sclera-clip`), "rx", n2(rx));
    write(el(`eye-${side}-sclera-clip`), "ry", n2(ry));
    write(
      el(`eye-${side}-pupil`),
      "transform",
      `translate(${n2(eye.pupilX)} ${n2(eye.pupilY)}) scale(${n2(eye.pupilScale)})`,
    );
    const lidY = Math.max(-ry, Math.min(meet, top));
    const halfW = rx * Math.sqrt(Math.max(0, 1 - (lidY / ry) ** 2));
    const lidOpacity = (eye.open < 0.97 ? 1 : 0) * (1 - eye.closedMix);
    write(
      el(`eye-${side}-lid`),
      "d",
      halfW > 0.5
        ? `M${n2(-halfW)} ${n2(lidY)}Q0 ${n2(lidY + 3.4 * (halfW / rx))} ${n2(halfW)} ${n2(lidY)}`
        : "M0 0",
    );
    write(el(`eye-${side}-lid`), "opacity", n2(halfW > 0.5 ? lidOpacity : 0));
    write(el(`eye-${side}-closed`), "opacity", n2(eye.closedMix));
  }

  // Cheeks glow stronger (and a little wider) when embarrassed.
  const flush = clamp01((f.blush - 0.75) / 0.25);
  for (const side of SIDES) {
    const blush = el(`blush-${side}`);
    write(blush, "rx", n2(13 + 4 * flush));
    write(blush, "ry", n2(7.6 + 2 * flush));
    write(blush, "opacity", n2(clamp01(f.blush)));
  }

  write(el("mouth"), "transform", `translate(${n2(f.mouthJitter)} 0)`);
  write(el("glint"), "transform", `translate(0 ${n2(f.glint.bob * 2.4)})`);
}

function closedEyePath(style: ClosedEyeStyle, side: Side): string {
  if (style === "sleep") return "M-10 0Q0 8.5 10 0";
  if (style === "squeeze") {
    return side === "left" ? "M-8 -6.5L5 0L-8 6.5" : "M8 -6.5L-5 0L8 6.5";
  }
  return "M-10 4Q0 -9 10 4";
}

/** How long a change of pose, face or mouth may take to play out. */
const LIVELY_MS = 1600;
const nowMs = () =>
  typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();

// ---------------------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------------------

export interface AnimatedBuddySvgProps {
  kind: CompanionKind;
  color: CompanionColor;
  accessory?: BuddyAccessory;
  state: BuddyState;
  expression: BuddyExpression;
  /** Synchronized to Web Audio dialogue blips during talking. */
  mouthOpen?: boolean;
  /** 0 = small 'o', 1 = medium, 2 = wide 'a/e'. */
  mouthVariant?: 0 | 1 | 2;
  pointDirection?: PointDirection;
  size?: number;
  reducedMotion?: boolean;
  className?: string;
}

export default function AnimatedBuddySvg({
  kind,
  color,
  accessory = "none",
  state,
  expression,
  mouthOpen = false,
  mouthVariant = 1,
  pointDirection = "left",
  size = 112,
  reducedMotion: reducedMotionProp,
  className = "",
}: AnimatedBuddySvgProps) {
  const uid = useId().replace(/:/g, "");
  const systemReduce = useReducedMotionConfig();
  const reduced = Boolean(reducedMotionProp || systemReduce);
  const { look } = useWardrobe();

  const accent = ACCENTS[color] ?? ACCENTS.mint;
  const bodyColors: readonly [string, string] =
    bodies[look.body].shades ?? SPECIES_SHADES[kind] ?? SPECIES_SHADES.fox;
  const hasCustomBody = look.body !== "original";
  const limb = limbPalette(kind, bodyColors, hasCustomBody);

  const primaryHat = ["beret", "bow", "sprout", "crown"].includes(accessory);
  const showBaseAccessory = !(
    (primaryHat && look.hat !== "none") ||
    (accessory === "glasses" && look.glasses !== "none") ||
    (accessory === "satchel" && look.bag !== "none")
  );

  const isScaredOrNervous =
    state === "scared_freeze" ||
    state === "jumping_to_nav" ||
    state === "grabbing_nav" ||
    state === "dragging_nav" ||
    state === "pulling_video" ||
    state === "throwing_video" ||
    state === "nervous" ||
    expression === "scared" ||
    expression === "nervous";

  const canOpenMouth = allowsOpenMouth(state, expression);
  const actualMouthOpen = canOpenMouth && state === "talking" && mouthOpen;

  const mouthMode = isScaredOrNervous
    ? "closed-squiggly"
    : state === "sleeping" || expression === "sleeping"
      ? "sleeping"
      : state === "embarrassed_hide" || expression === "embarrassed"
        ? "embarrassed"
        : state === "surprised" || expression === "surprised"
          ? "surprised"
          : state === "confused" || expression === "confused"
            ? "confused"
            : actualMouthOpen
              ? `talking-${mouthVariant}`
              : state === "happy" ||
                  expression === "happy" ||
                  expression === "relieved"
                ? "happy"
                : "normal";

  const closedStyle = resolveFace(
    state,
    expression,
    STATE_DEFAULT_EXPRESSION[state],
    resolveBuddyPose(state, pointDirection),
  ).closedStyle;

  const birdFace = kind === "owl" || kind === "penguin";
  const isBot = kind === "bot";
  const face = isBot ? BOT_FACE : FUR_FACE;
  const eyeY = birdFace ? 137 : 139;
  const eyeX = birdFace || isBot ? 29 : 31;

  const geometry: Geometry = {
    sockFrom: limb.sock ? limb.sockFrom : null,
    eyeX,
    eyeY,
    // The robot's antenna uses the tail rig, so it sways and springs like a tail.
    tailPivot:
      kind === "fox"
        ? ANATOMY.tailPivot
        : kind === "cat"
          ? { x: 204, y: 242 }
          : kind === "axolotl"
            ? { x: 200, y: 245 }
            : isBot
              ? { x: 160, y: 80 }
              : null,
    tailGain: kind === "axolotl" ? 0.5 : isBot ? 0.4 : 1,
    earPivots:
      kind === "fox"
        ? { left: ANATOMY.leftEarPivot, right: ANATOMY.rightEarPivot }
        : kind === "rabbit"
          ? { left: { x: 132, y: 100 }, right: { x: 188, y: 100 } }
          : kind === "panda"
            ? { left: { x: 120, y: 96 }, right: { x: 200, y: 96 } }
            : kind === "axolotl"
              ? { left: { x: 108, y: 128 }, right: { x: 212, y: 128 } }
              : isBot
                ? { left: { x: 92, y: 138 }, right: { x: 228, y: 138 } }
                : null,
    earGain: kind === "fox" || kind === "rabbit" ? 1 : isBot ? 0.3 : 0.45,
  };

  // --- Rig lifecycle ------------------------------------------------------------------
  const rigInput: RigInput = {
    state,
    expression,
    pointDirection,
    mouthOpen: actualMouthOpen,
    reduced,
  };
  const rigRef = useRef<BuddyRig | null>(null);
  if (rigRef.current === null) {
    rigRef.current = new BuddyRig(rigInput, nowMs());
  }
  const elsRef = useRef<Map<string, Element>>(new Map());
  const writerRef = useRef<Writer | null>(null);
  if (writerRef.current === null) writerRef.current = createWriter();
  const geometryRef = useRef(geometry);
  geometryRef.current = geometry;

  const bind = useMemo(() => {
    const callbacks = new Map<string, (node: Element | null) => void>();
    return (key: string) => {
      let callback = callbacks.get(key);
      if (!callback) {
        callback = (node: Element | null) => {
          if (node) elsRef.current.set(key, node);
          else elsRef.current.delete(key);
        };
        callbacks.set(key, callback);
      }
      return callback;
    };
  }, []);

  /** Until when Buddy is on the move. After that Buddy only breathes and blinks, on the slow clock. */
  const livelyUntil = useRef(0);
  const actRef = useRef("");

  // Feed the latest props to the rig and draw before the browser paints.
  useLayoutEffect(() => {
    const rig = rigRef.current;
    const write = writerRef.current;
    if (!rig || !write) return;
    const t = nowMs();
    const act = `${state} ${expression} ${pointDirection} ${actualMouthOpen}`;
    if (act !== actRef.current) livelyUntil.current = t + LIVELY_MS;
    actRef.current = act;
    rig.update(rigInput, t);
    rig.step(t);
    applyFrame(rig.frame(), elsRef.current, geometryRef.current, write);
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
      return undefined;
    }
    let frameId = 0;
    const draw = () => {
      const rig = rigRef.current;
      const write = writerRef.current;
      if (!rig || !write) return;
      rig.step(nowMs());
      applyFrame(rig.frame(), elsRef.current, geometryRef.current, write);
    };
    const quick = () => {
      draw();
      frameId = nowMs() < livelyUntil.current ? window.requestAnimationFrame(quick) : 0;
    };
    const stop = onSlowClock(() => {
      if (!frameId) quick();
    });
    return () => {
      stop();
      window.cancelAnimationFrame(frameId);
    };
  }, []);

  // --- Ids --------------------------------------------------------------------------------
  const headGradId = `b2-body-${uid}`;
  const torsoGradId = `b2-torso-${uid}`;
  const blushId = `b2-blush-${uid}`;
  const scarfId = `b2-scarf-${uid}`;
  const irisId = `b2-iris-${uid}`;
  const visorId = `b2-visor-${uid}`;
  const titleId = `b2-title-${uid}`;
  const fadeId = (side: Side) => `b2-armfade-${side}-${uid}`;
  const edgeId = (side: Side) => `b2-armedge-${side}-${uid}`;

  const torsoFill =
    kind === "panda"
      ? hasCustomBody
        ? bodyColors[1]
        : "#44534D"
      : kind === "rabbit"
        ? hasCustomBody
          ? bodyColors[0]
          : "#EEDFD9"
        : kind === "dragon"
          ? hasCustomBody
            ? bodyColors[0]
            : "#8CBAA4"
          : `url(#${torsoGradId})`;

  // --- Pieces -------------------------------------------------------------------------------
  const renderArm = (side: Side, slot: Slot) => {
    const key = `arm-${side}-${slot}`;
    return (
      <g
        key={key}
        ref={bind(key)}
        className={`b2-arm b2-arm-${side}`}
        data-arm-side={side}
        data-behind-torso={slot === "back" ? "true" : "false"}
      >
        {/* Soft edge underlay: forearm, sock and paw outlines composited together. */}
        <g opacity="0.85">
          <path
            ref={bind(`${key}-limb-under`)}
            fill={`url(#${edgeId(side)})`}
            stroke={`url(#${edgeId(side)})`}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          {limb.sock && (
            <path
              ref={bind(`${key}-sock-under`)}
              fill={limb.sockEdge}
              stroke={limb.sockEdge}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
          )}
          <g ref={bind(`${key}-paw-under`)}>
            <ellipse cy={PAW_CY} rx={PAW_RX + 1.3} ry={PAW_RY + 1.3} fill={limb.pawEdge} />
          </g>
        </g>
        <path ref={bind(`${key}-limb`)} fill={`url(#${fadeId(side)})`} />
        {limb.sock && <path ref={bind(`${key}-sock`)} fill={limb.sock} />}
        <g ref={bind(`${key}-paw`)}>
          <ellipse cy={PAW_CY} rx={PAW_RX} ry={PAW_RY} fill={limb.paw} />
        </g>
      </g>
    );
  };

  const renderPaper = (slot: Slot) => {
    const key = `paper-${slot}`;
    return (
      <g
        key={key}
        ref={bind(key)}
        className="b2-paper-prop"
        data-paper-slot={slot}
      >
        <g ref={bind(`${key}-inner`)}>
          <path
            d={PAPER_LEFT_PATH}
            fill="#fffdf5"
            stroke="#9e8c6e"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect x="-21" y="-15" width="11" height="3.6" rx="1.8" fill={accent.dark} />
          <path
            d="M-21 -5.5h15M-21 1.5h16M-21 8.5h12"
            stroke="#8aa191"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <g ref={bind(`${key}-flap`)}>
            <g ref={bind(`${key}-flap-front`)}>
              <path
                d={PAPER_RIGHT_PATH}
                fill="#fffdf5"
                stroke="#9e8c6e"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M5 -12.5h15M5 -5.5h16M5 1.5h11"
                stroke="#8aa191"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="16" cy="11" r="4.6" fill="#2f7d57" opacity="0.18" />
              <path
                d="M13.6 11l1.7 1.8 3.2-3.4"
                fill="none"
                stroke="#2f7d57"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <g ref={bind(`${key}-flap-back`)}>
              <path
                d={PAPER_RIGHT_PATH}
                fill="#f3e9d4"
                stroke="#9e8c6e"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </g>
          </g>
          <path d="M0 -19V19" stroke="#e2d4b6" strokeWidth="1.2" />
        </g>
      </g>
    );
  };

  const renderEye = (side: Side) => {
    const ex = 160 + (side === "left" ? -eyeX : eyeX);
    const lidClipId = `b2-lid-${side}-${uid}`;
    const scleraClipId = `b2-sclera-${side}-${uid}`;
    return (
      <g key={side} transform={`translate(${ex} ${eyeY})`}>
        <clipPath id={lidClipId}>
          <rect ref={bind(`eye-${side}-lid-clip`)} x="-15" y="-18" width="30" height="40" />
        </clipPath>
        <clipPath id={scleraClipId}>
          <ellipse ref={bind(`eye-${side}-sclera-clip`)} rx="12" ry="13.5" />
        </clipPath>
        <g clipPath={`url(#${lidClipId})`}>
          <ellipse
            ref={bind(`eye-${side}-sclera`)}
            rx="12"
            ry="13.5"
            fill={isBot ? "none" : "#fffdf8"}
            stroke={isBot ? "none" : INK}
            strokeWidth="1.6"
          />
          <g clipPath={`url(#${scleraClipId})`}>
            <g ref={bind(`eye-${side}-pupil`)}>
              {isBot ? (
                // LED eye: a soft halo and a bright core that glance around the visor.
                <>
                  <ellipse rx="11.5" ry="13" fill={BOT_LED} opacity="0.22" />
                  <ellipse rx="8" ry="10" fill={BOT_LED} />
                </>
              ) : (
                <ellipse rx="9.4" ry="10.8" fill={`url(#${irisId})`} />
              )}
              {look.eyes === "button" ? (
                <path d="m-4 -4 8 8m-8 0 8-8" stroke="#e8c5a4" strokeWidth="1.8" />
              ) : look.eyes === "star" ? (
                <path d="m-1 -8 2 4 4 1-4 2-1 4-2-4-4-2 4-1Z" fill="#fff5de" />
              ) : (
                <>
                  <ellipse cx="-3" cy="-4.5" rx="3.2" ry="2.8" fill="#ffffff" />
                  <circle cx="3.5" cy="2.5" r="1.4" fill="#fff8e8" />
                </>
              )}
            </g>
          </g>
        </g>
        <path
          ref={bind(`eye-${side}-lid`)}
          d="M0 0"
          fill="none"
          stroke={face.lid}
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0"
        />
        <g ref={bind(`eye-${side}-closed`)} opacity="0">
          <path
            d={closedEyePath(closedStyle, side)}
            fill="none"
            stroke={face.lid}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    );
  };

  const mouthY = eyeY + 26;
  const renderMouth = () => {
    switch (mouthMode) {
      case "closed-squiggly":
        // Scared and nervous faces keep the mouth closed: a small wavy line, never open.
        return (
          <path
            d={`M149 ${mouthY} q2.75 -3.2 5.5 0 t5.5 0 t5.5 0 t5.5 0`}
            fill="none"
            stroke={face.line}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case "surprised":
        return (
          <ellipse
            cx="160"
            cy={mouthY}
            rx="4.6"
            ry="5.8"
            fill={face.gasp}
            stroke={face.line}
            strokeWidth="1.6"
          />
        );
      case "confused":
        return (
          <path
            d={`M152 ${mouthY} q4 -3.5 8 0 t8 -1.5`}
            fill="none"
            stroke={face.soft}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        );
      case "embarrassed":
        return (
          <path
            d={`M154 ${mouthY} q3 -2.6 6 0 t6 0`}
            fill="none"
            stroke={face.soft}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        );
      case "sleeping":
        return <ellipse cx="160" cy={mouthY} rx="3.4" ry="2.8" fill={face.snore} />;
      case "talking-0":
        return (
          <g>
            <ellipse
              cx="160"
              cy={mouthY - 0.5}
              rx="4.4"
              ry="5"
              fill={face.open}
              stroke={face.edge}
              strokeWidth="1.6"
            />
            <ellipse cx="160" cy={mouthY + 2.2} rx="2.4" ry="1.4" fill={face.tongue} />
          </g>
        );
      case "talking-2":
        return (
          <g>
            <path
              d={`M150 ${mouthY - 4} Q160 ${mouthY - 6} 170 ${mouthY - 4} Q168.5 ${mouthY + 8} 160 ${mouthY + 8} Q151.5 ${mouthY + 8} 150 ${mouthY - 4}Z`}
              fill={face.open}
              stroke={face.edge}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <ellipse cx="160" cy={mouthY + 4.6} rx="5" ry="2.4" fill={face.tongue} />
          </g>
        );
      case "talking-1":
        return (
          <g>
            <path
              d={`M152 ${mouthY - 3} Q160 ${mouthY - 5} 168 ${mouthY - 3} Q166.5 ${mouthY + 5.5} 160 ${mouthY + 5.5} Q153.5 ${mouthY + 5.5} 152 ${mouthY - 3}Z`}
              fill={face.open}
              stroke={face.edge}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <ellipse cx="160" cy={mouthY + 2.8} rx="3.6" ry="1.8" fill={face.tongue} />
          </g>
        );
      case "happy":
        if (expression === "relieved" && state !== "happy") {
          return (
            <path
              d={`M150 ${mouthY - 3} Q160 ${mouthY + 5} 170 ${mouthY - 3}`}
              fill="none"
              stroke={face.soft}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          );
        }
        return (
          <g>
            <path
              d={`M149 ${mouthY - 4} Q160 ${mouthY - 2} 171 ${mouthY - 4} Q168 ${mouthY + 8} 160 ${mouthY + 8} Q152 ${mouthY + 8} 149 ${mouthY - 4}Z`}
              fill={face.open}
              stroke={face.edge}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <ellipse cx="160" cy={mouthY + 4.8} rx="4.6" ry="2.3" fill={face.tongue} />
          </g>
        );
      default:
        if (isBot) {
          // The poster robot's wide, friendly LED smile.
          return (
            <path
              d={`M149 ${mouthY - 3} Q160 ${mouthY + 6} 171 ${mouthY - 3}`}
              fill="none"
              stroke={face.line}
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        }
        return birdFace ? (
          <path
            d={`M152 ${eyeY + 17} Q160 ${eyeY + 12} 168 ${eyeY + 17} L160 ${eyeY + 28}Z`}
            fill="#DFA46F"
          />
        ) : (
          <path
            d={`M160 ${eyeY + 19} v3.5 m-7.5 1 q3.75 5.5 7.5 0 q3.75 5.5 7.5 0`}
            fill="none"
            stroke="#655044"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
    }
  };

  const mood: "sweat" | "question" | "bang" | "sleep" | null =
    isScaredOrNervous || state === "embarrassed_hide"
      ? "sweat"
      : state === "confused"
        ? "question"
        : state === "surprised"
          ? "bang"
          : state === "sleeping"
            ? "sleep"
            : null;

  const renderBaseAccessory = () => {
    if (!showBaseAccessory || accessory === "none") return null;
    switch (accessory) {
      case "flower":
        return (
          <g transform="translate(160 76)">
            {[-54, -27, 0, 27, 54].map((x, i) => (
              <g
                key={i}
                transform={`translate(${x} ${x === 0 ? -13 : Math.abs(x) === 54 ? 5 : -5})`}
              >
                <circle r="10" fill={i % 2 ? "#f2a9b8" : "#ffe4b5"} />
                <circle cx="-9" cy="0" r="7" fill="#ffd8e6" />
                <circle cx="9" cy="0" r="7" fill="#ffd8e6" />
                <circle cx="0" cy="-9" r="7" fill="#ffd8e6" />
                <circle cx="0" cy="9" r="7" fill="#ffd8e6" />
                <circle r="5" fill="#f5b84b" />
              </g>
            ))}
          </g>
        );
      case "beanie":
        return (
          <g transform="translate(160 67)">
            <path
              d="M-53 30Q-49-39 0-48Q49-39 53 30Z"
              fill={accent.dark}
              stroke="#425e55"
              strokeWidth="2.5"
            />
            <rect
              x="-56"
              y="18"
              width="112"
              height="22"
              rx="10"
              fill={accent.light}
              stroke="#425e55"
              strokeWidth="2.3"
            />
            <circle cy="-50" r="15" fill={accent.light} />
          </g>
        );
      case "star":
        return (
          <g transform="translate(204 83) rotate(15)">
            <path
              d="M0-30L8-9L31-9L13 6L19 29L0 16L-19 29L-13 6L-31-9L-8-9Z"
              fill="#f9d478"
              stroke="#b48739"
              strokeWidth="3"
            />
            <circle cx="-5" cy="-5" r="3" fill="#fff4bf" />
          </g>
        );
      case "wizard":
        return (
          <g transform="translate(160 79) rotate(-8)">
            <path
              d="M-49 8L-12-72Q0-84 10-72L39 8Z"
              fill="#7866ab"
              stroke="#524378"
              strokeWidth="3"
            />
            <ellipse cy="10" rx="62" ry="13" fill="#5d5195" />
            <path
              d="M-23-12L-9-4L0-16L9-4L22-12"
              fill="none"
              stroke="#f7dc98"
              strokeWidth="6"
            />
            <circle cx="0" cy="-46" r="5" fill="#ffe7a0" />
          </g>
        );
      case "beret":
        return (
          <g transform="rotate(-11 155 83)">
            <path
              d="M105 83Q99 68 118 61Q136 47 151 52Q187 47 199 67Q207 80 185 84Z"
              fill="#b65f50"
              stroke="#89493c"
              strokeWidth="2.5"
            />
            <path d="M115 81Q145 85 189 77L187 85Q145 96 117 88Z" fill="#783f39" />
          </g>
        );
      case "headphones":
        return (
          <g fill={accent.dark} stroke="#455856" strokeWidth="3.5">
            <path d="M92 136C81 59 232 55 228 136" fill="none" strokeWidth="10" />
            <rect x="85" y="117" width="20" height="43" rx="9" transform="rotate(-8 95 139)" />
            <rect x="215" y="117" width="20" height="43" rx="9" transform="rotate(8 225 139)" />
          </g>
        );
      case "sprout":
        return (
          <g transform="translate(191 84) rotate(12)">
            <path d="M-2 2Q2-11 3-22" fill="none" stroke="#487e58" strokeWidth="4" />
            <path d="M2-14Q-18-9-23-29Q-1-32 2-14" fill="#91b873" />
            <path d="M3-19Q5-38 24-40Q25-19 3-19" fill="#568c62" />
            <rect x="-12" y="-1" width="24" height="7" rx="3.5" fill="#d6a15f" />
          </g>
        );
      case "glasses":
        return (
          <g fill="none" stroke="#846B65" strokeWidth="3.5">
            <circle cx="129" cy="138" r="20" />
            <circle cx="191" cy="138" r="20" />
            <path d="M149 137Q160 130 171 137M108 134L98 129M212 134L222 129" />
          </g>
        );
      case "bow":
        return (
          <g transform="translate(194 89) rotate(18)">
            <path d="M0 0Q-29-25-26 0Q-29 25 0 0Q29-25 26 0Q29 25 0 0" fill={accent.dark} />
            <circle r="7" fill={accent.light} />
          </g>
        );
      case "crown":
        return (
          <g transform="translate(160 76) rotate(-8)">
            <path
              d="M-31 0L-38-34L-15-21L0-44L15-21L38-34L31 0Z"
              fill="#E6C36E"
              stroke="#CDA44E"
              strokeWidth="2"
            />
            <circle cy="-19" r="5" fill={accent.dark} />
          </g>
        );
      default:
        return null;
    }
  };

  const isAirborne =
    state === "flying_in" ||
    state === "flying_out" ||
    state === "jumping_to_nav" ||
    state === "returning_from_nav";

  const lookGlassesOnly = { ...look, bag: "none" as const };
  const lookBagOnly = { ...look, glasses: "none" as const };

  return (
    <svg
      ref={bind("root")}
      width={size}
      height={size}
      viewBox="24 14 272 272"
      className={`b2-buddy-svg ${className}`}
      data-buddy-state={state}
      data-buddy-expression={expression}
      data-mouth={mouthMode}
      data-species={kind}
      data-accessory={accessory}
      role="img"
      aria-labelledby={titleId}
      style={{ overflow: "visible", display: "block" }}
    >
      <title id={titleId}>{SPECIES_NAMES[kind]}</title>
      <defs>
        <linearGradient id={irisId} x2=".2" y2="1">
          <stop stopColor="#262430" />
          <stop offset=".62" stopColor="#4c383d" />
          <stop offset="1" stopColor="#7f614d" />
        </linearGradient>
        <radialGradient id={headGradId} cx="36%" cy="23%" r="85%">
          <stop stopColor={bodyColors[0]} />
          <stop offset=".52" stopColor={bodyColors[0]} />
          <stop offset="1" stopColor={bodyColors[1]} />
        </radialGradient>
        <radialGradient
          id={torsoGradId}
          gradientUnits="userSpaceOnUse"
          cx="146"
          cy="190"
          r="86"
        >
          <stop stopColor={bodyColors[0]} />
          <stop offset=".5" stopColor={bodyColors[0]} />
          <stop offset="1" stopColor={bodyColors[1]} />
        </radialGradient>
        {SIDES.map((side) => (
          <linearGradient
            key={`fade-${side}`}
            id={fadeId(side)}
            ref={bind(`fade-${side}`)}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2="16"
          >
            <stop stopColor={limb.arm} stopOpacity="0" />
            <stop offset=".3" stopColor={limb.arm} stopOpacity="1" />
            <stop offset="1" stopColor={limb.arm} stopOpacity="1" />
          </linearGradient>
        ))}
        {SIDES.map((side) => (
          <linearGradient
            key={`edge-${side}`}
            id={edgeId(side)}
            ref={bind(`edge-${side}`)}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2="16"
          >
            <stop stopColor={limb.armEdge} stopOpacity="0" />
            <stop offset=".38" stopColor={limb.armEdge} stopOpacity="0" />
            <stop offset=".62" stopColor={limb.armEdge} stopOpacity="1" />
            <stop offset="1" stopColor={limb.armEdge} stopOpacity="1" />
          </linearGradient>
        ))}
        <radialGradient id={blushId}>
          <stop stopColor="#e58f89" stopOpacity=".92" />
          <stop offset=".62" stopColor="#efaea1" stopOpacity=".62" />
          <stop offset="1" stopColor="#efa996" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={scarfId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={accent.light} />
          <stop offset="1" stopColor={accent.dark} />
        </linearGradient>
        {isBot && (
          <linearGradient id={visorId} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={BOT_VISOR_TOP} />
            <stop offset="1" stopColor={BOT_VISOR_BOTTOM} />
          </linearGradient>
        )}
      </defs>

      {/* Speed lines while airborne. */}
      {isAirborne && !reduced && (
        <g stroke={accent.dark} strokeWidth="2.6" strokeLinecap="round" opacity="0.42">
          <path d="M52 122 h22" />
          <path d="M44 150 h26" />
        </g>
      )}

      <ellipse ref={bind("shadow")} cx="0" cy="0" rx="54" ry="8.5" fill="#243a2d" opacity="0.14" />

      {/* Whole body, pivoting at the feet so squash & stretch keeps them planted. */}
      <g ref={bind("body")}>
        {/* Tails and wings sit behind everything else. */}
        {kind === "fox" && (
          <g ref={bind("tail")}>
            <path
              d="M214 241C273 247 290 184 250 157C262 191 225 193 205 214Z"
              fill={`url(#${headGradId})`}
            />
            <path
              d="M250 157C270 171 277 192 267 214C252 216 238 207 235 195C250 188 256 174 250 157Z"
              fill="#FFF1DA"
            />
          </g>
        )}
        {kind === "cat" && (
          <g ref={bind("tail")}>
            <path
              d="M204 242C262 253 271 203 248 196"
              fill="none"
              stroke={hasCustomBody ? bodyColors[1] : "#BCAE9E"}
              strokeWidth="20"
              strokeLinecap="round"
            />
          </g>
        )}
        {kind === "dragon" && (
          <>
            <path d="M202 230Q281 246 263 182Q245 207 220 204Z" fill="#79A595" />
            <g transform="translate(160 198)">
              <g ref={bind("wings")}>
                <path
                  d="M-48 -3Q-97 -46 -102 1L-76 -1L-81 24Z M48 -3Q97 -46 102 1L76 -1L81 24Z"
                  fill="#BDD7BE"
                  stroke="#7EA58A"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </>
        )}
        {kind === "axolotl" && (
          <g ref={bind("tail")}>
            <path
              d="M192 243Q227 221 224 198Q245 202 240 221Q258 214 259 194Q273 257 192 253Z"
              fill="#e89da3"
              stroke="#c97e88"
              strokeWidth="2"
            />
          </g>
        )}
        {kind === "rabbit" && <ellipse cx="236" cy="221" rx="20" ry="20" fill="#FFF7EF" />}

        {/* Behind-the-back layer: the note and any paw reaching behind the hip. */}
        {renderPaper("back")}
        {SIDES.map((side) => renderArm(side, "back"))}

        {/* Torso, belly, outfit, scarf and feet. */}
        {kind === "owl" ? (
          <ellipse cx="160" cy="213" rx="61" ry="60" fill={torsoFill} />
        ) : (
          <path
            d={TORSO_PATH}
            fill={torsoFill}
            stroke={isBot ? BOT_TRIM : undefined}
            strokeWidth={isBot ? 1.5 : undefined}
            transform={kind === "panda" ? "translate(160 0) scale(1.08 1) translate(-160 0)" : undefined}
          />
        )}
        {isBot ? (
          // Chest badge: the lightbulb emblem from the Focus Buddy Bot poster.
          <g>
            <circle cx="160" cy="219" r="19" fill={BOT_BADGE} stroke={BOT_TRIM} strokeWidth="2" />
            <path d={BOT_BULB_PATH} fill={BOT_BULB} />
            <path d={BOT_BULB_LINES} stroke={BOT_BULB} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        ) : (
          <ellipse
            cx="160"
            cy="219"
            rx={kind === "owl" ? 38 : 30}
            ry={kind === "owl" ? 41 : 32}
            fill={kind === "dragon" ? "#E5EAC6" : kind === "owl" ? "#F6EBD9" : "#FFF4E4"}
          />
        )}
        <Garment look={look} />
        {isBot ? (
          // Neck collar where the helmet meets the shell (the robot wears no scarf).
          <path d="M134 186Q160 196 186 186L186 194Q160 205 134 194Z" fill={BOT_TRIM} />
        ) : (
          <>
            <path
              d="M130 183Q160 193 190 183L190 196Q160 208 130 196Z"
              fill={`url(#${scarfId})`}
            />
            <path
              d="M178 196L195 195L201 225Q191 231 180 225Z"
              fill={`url(#${scarfId})`}
            />
          </>
        )}
        <ellipse cx="134" cy="254" rx="18" ry="11" fill={limb.feet} />
        <ellipse cx="186" cy="254" rx="18" ry="11" fill={limb.feet} />
        <Finishing look={lookBagOnly} />

        {/* Head, pivoting at the neck. */}
        <g ref={bind("head")}>
          {isBot && (
            <>
              {/* Antenna: driven by the tail rig, so it sways and springs. */}
              <g ref={bind("tail")}>
                <path d="M160 84V61" stroke={BOT_TRIM} strokeWidth="4.5" strokeLinecap="round" />
                <circle cx="160" cy="55" r="9.5" fill={BOT_LED} opacity="0.25" />
                <circle cx="160" cy="55" r="6.2" fill={BOT_LED} />
                <circle cx="157.8" cy="52.8" r="1.9" fill="#ffffff" opacity="0.85" />
              </g>
              {/* Ear pods in the chosen colour, tucked behind the helmet's sides. */}
              <g ref={bind("ear-left")}>
                <rect x="80" y="116" width="16" height="44" rx="8" fill={accent.dark} />
                <rect x="84" y="124" width="5" height="26" rx="2.5" fill={accent.light} opacity="0.8" />
              </g>
              <g ref={bind("ear-right")}>
                <rect x="224" y="116" width="16" height="44" rx="8" fill={accent.dark} />
                <rect x="231" y="124" width="5" height="26" rx="2.5" fill={accent.light} opacity="0.8" />
              </g>
              <path d={BOT_HEAD_PATH} fill={`url(#${headGradId})`} stroke={BOT_TRIM} strokeWidth="1.5" />
              <path d={BOT_VISOR_PATH} fill={`url(#${visorId})`} />
              <path
                d={BOT_VISOR_GLOSS_PATH}
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                opacity="0.28"
              />
            </>
          )}
          {kind === "fox" && (
            <>
              <g ref={bind("ear-left")}>
                <path
                  d="M119 108C99 92 96 57 99 40C122 43 144 61 150 82Z"
                  fill={`url(#${headGradId})`}
                />
                <path d="M116 89C107 76 106 62 107 54C122 61 131 72 134 84Z" fill="#B87258" />
                <path d="M99 40C110 41.4 118 44.5 119 46.4Q108 54 97.6 62C97 54 97.8 46 99 40Z" fill={limb.feet} />
              </g>
              <g ref={bind("ear-right")}>
                <path
                  d="M201 108C221 92 224 57 221 40C198 43 176 61 170 82Z"
                  fill={`url(#${headGradId})`}
                />
                <path d="M204 89C213 76 214 62 213 54C198 61 189 72 186 84Z" fill="#B87258" />
                <path d="M221 40C210 41.4 202 44.5 201 46.4Q212 54 222.4 62C223 54 222.2 46 221 40Z" fill={limb.feet} />
              </g>
              <path d={FOX_HEAD_PATH} fill={`url(#${headGradId})`} />
              <path d={FOX_MASK_PATH} fill="#FFF1DA" />
            </>
          )}
          {kind === "owl" && (
            <>
              <path
                d="M97 110 L96 63 Q124 65 141 83 Q160 77 179 83 Q196 65 224 63 L223 110 C246 156 213 192 160 194 C107 192 74 156 97 110Z"
                fill={`url(#${headGradId})`}
              />
              <path
                d="M160 115 C126 84 94 107 100 140 C102 171 134 180 160 173 C186 180 218 171 220 140 C226 107 194 84 160 115Z"
                fill="#F8EFDF"
              />
            </>
          )}
          {kind === "cat" && (
            <>
              <path
                d="M100 111 L102 53 Q122 55 144 81 Q160 78 177 81 Q197 55 218 53 L220 111 C243 155 218 191 160 193 C102 191 77 155 100 111Z"
                fill={`url(#${headGradId})`}
              />
              <path d="M112 91 L113 68 L134 85Z M186 85 L207 68 L208 91Z" fill="#D9AA9E" />
              <ellipse cx="160" cy="162" rx="26" ry="20" fill="#F6F0E4" />
              <path
                d="M103 151 l-22-4 m23 13-21 3 m134-12 22-4 m-23 13 21 3"
                fill="none"
                stroke="#9C8A79"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </>
          )}
          {kind === "rabbit" && (
            <>
              <g ref={bind("ear-left")}>
                <ellipse
                  cx="126"
                  cy="73"
                  rx="20"
                  ry="62"
                  fill={hasCustomBody ? bodyColors[0] : "#EFE1DA"}
                  transform="rotate(-12 126 73)"
                />
                <ellipse cx="126" cy="66" rx="10" ry="42" fill="#E8B7BA" transform="rotate(-12 126 73)" />
              </g>
              <g ref={bind("ear-right")}>
                <ellipse
                  cx="194"
                  cy="73"
                  rx="20"
                  ry="62"
                  fill={hasCustomBody ? bodyColors[0] : "#EFE1DA"}
                  transform="rotate(12 194 73)"
                />
                <ellipse cx="194" cy="66" rx="10" ry="42" fill="#E8B7BA" transform="rotate(12 194 73)" />
              </g>
              <ellipse cx="160" cy="138" rx="69" ry="59" fill={hasCustomBody ? bodyColors[0] : "#FFF4E9"} />
            </>
          )}
          {kind === "panda" && (
            <>
              <g ref={bind("ear-left")}>
                <circle cx="111" cy="85" r="25" fill="#44534D" />
              </g>
              <g ref={bind("ear-right")}>
                <circle cx="209" cy="85" r="25" fill="#44534D" />
              </g>
              <ellipse cx="160" cy="135" rx="74" ry="62" fill={hasCustomBody ? bodyColors[0] : "#FFF9EB"} />
              <ellipse cx="129" cy="137" rx="20" ry="25" fill="#65746B" transform="rotate(22 129 137)" />
              <ellipse cx="191" cy="137" rx="20" ry="25" fill="#65746B" transform="rotate(-22 191 137)" />
            </>
          )}
          {kind === "dragon" && (
            <>
              <path d="M113 102L108 58L133 86 M187 86L212 58L207 102" fill="#DCC698" />
              <ellipse cx="160" cy="137" rx="70" ry="61" fill={hasCustomBody ? bodyColors[0] : "#A6CDB5"} />
              <path d="M148 79L161 57L174 79 M153 64L160 47L169 64" fill="#77A18B" />
              <ellipse cx="160" cy="165" rx="36" ry="22" fill="#CBE0BC" />
            </>
          )}
          {kind === "axolotl" && (
            <>
              {SIDES.map((side) => (
                <g key={side} ref={bind(`ear-${side}`)}>
                  <g
                    transform={side === "right" ? "translate(320 0) scale(-1 1)" : undefined}
                    stroke="#ce8389"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  >
                    <path
                      d="M101 129Q67 115 65 82Q91 87 106 113Q82 81 88 63Q113 82 115 116Z"
                      fill="#eaa0a2"
                    />
                    <path d="M102 132Q76 112 55 119Q61 141 99 148Z" fill="#f3b6ac" />
                  </g>
                </g>
              ))}
              <path
                d="M84 140Q85 93 133 86Q162 77 188 86Q237 95 236 140Q239 190 161 196Q80 192 84 140Z"
                fill={`url(#${headGradId})`}
              />
            </>
          )}
          {kind === "penguin" && (
            <>
              <path
                d="M87 137Q87 85 146 76Q143 67 151 60Q157 72 163 73Q166 61 178 63L173 76Q231 82 233 138Q234 191 161 194Q87 192 87 137Z"
                fill={`url(#${headGradId})`}
              />
              <path
                d="M160 123Q139 98 116 114Q92 132 108 163Q119 188 160 188Q201 188 213 161Q226 129 204 114Q181 98 160 123Z"
                fill="#fff6e7"
              />
            </>
          )}

          {/* Face */}
          <g className="b2-face">
            {SIDES.map((side) => (
              <ellipse
                key={side}
                ref={bind(`blush-${side}`)}
                cx={160 + (side === "left" ? -1 : 1) * (eyeX + 12)}
                cy={eyeY + 19}
                rx="13"
                ry="7.6"
                fill={`url(#${blushId})`}
                opacity="0.7"
              />
            ))}

            {look.texture === "freckles" &&
              [0, 1, 2, 3, 4, 5].map((i) => (
                <g key={i} fill={bodyColors[1]}>
                  {[-1, 1].map((k) => (
                    <circle
                      key={k}
                      cx={160 + k * (eyeX + 6 + (i % 3) * 4)}
                      cy={eyeY + 14 + Math.floor(i / 3) * 4}
                      r="1.65"
                    />
                  ))}
                </g>
              ))}
            {look.texture === "stitch" && (
              <path
                d={`M115 ${eyeY + 16}q6 10 18 14m54 0q12-3 18-14`}
                fill="none"
                stroke={bodyColors[1]}
                strokeWidth="2.2"
                strokeDasharray="3 3"
              />
            )}

            <g
              className="b2-eyebrows"
              fill="none"
              stroke={face.brow}
              strokeWidth={isBot ? 2.6 : 3.1}
              strokeLinecap="round"
              opacity={state === "sleeping" || expression === "sleeping" ? 0.45 : 0.88}
            >
              <g ref={bind("brow-left")}>
                <path d="M-9 1Q0 -4.5 9 0.5" />
              </g>
              <g ref={bind("brow-right")}>
                <path d="M-9 0.5Q0 -4.5 9 1" />
              </g>
            </g>

            <g className="b2-eyes">{SIDES.map((side) => renderEye(side))}</g>

            {kind !== "owl" && kind !== "penguin" && kind !== "axolotl" && !isBot && (
              <path
                d={`M156 ${eyeY + 14}Q160 ${eyeY + 11.5} 164 ${eyeY + 14}Q163 ${eyeY + 18.5} 160 ${eyeY + 18.5}Q157 ${eyeY + 18} 156 ${eyeY + 14}`}
                fill="#655044"
              />
            )}

            <g ref={bind("mouth")} className="b2-mouth" data-mouth={mouthMode}>
              {renderMouth()}
            </g>
          </g>

          {/* Accessories and wardrobe headwear stay locked to the head. */}
          <g transform={`translate(${look.x} ${look.y})`}>
            {renderBaseAccessory()}
            <Headwear look={look} />
          </g>
          <Finishing look={lookGlassesOnly} />

          {/* Small emotion marks next to the head. */}
          {mood && (
            <g ref={bind("glint")} className="b2-emotion-mark" data-mark={mood}>
              {mood === "sweat" && (
                <path
                  d="M232 94Q239 107 232 114Q225 107 232 94Z"
                  fill="#7dd3fc"
                  stroke="#0284c7"
                  strokeWidth="1.6"
                />
              )}
              {mood === "question" && (
                <g transform="translate(238 74) rotate(8)">
                  <path
                    d="M-7 -8q0-9 8-9t8 7q0 5-5 8t-2.5 6"
                    fill="none"
                    stroke="#d97706"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                  <circle cx="1.5" cy="12" r="2.5" fill="#d97706" />
                </g>
              )}
              {mood === "bang" && (
                <g transform="translate(238 70)" fill="#dc2626">
                  <rect x="-2.8" y="-18" width="5.6" height="21" rx="2.8" />
                  <circle cx="0" cy="10" r="3.1" />
                </g>
              )}
              {mood === "sleep" && (
                <g fill={accent.dark} fontFamily="sans-serif" fontWeight="700">
                  <text x="228" y="88" fontSize="17">
                    z
                  </text>
                  <text x="244" y="68" fontSize="22">
                    Z
                  </text>
                </g>
              )}
            </g>
          )}
        </g>

        {/* In-front layer: the open note, then the paws gripping it. */}
        {renderPaper("front")}
        {SIDES.map((side) => renderArm(side, "front"))}
      </g>

      <Glints effect={look.effect} />
    </svg>
  );
}
