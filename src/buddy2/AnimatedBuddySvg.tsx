/**
 * Buddy 2.0 — Handcrafted Anatomical Rig & Pose-to-Pose Animation Engine.
 *
 * Architecture guarantees:
 * - Authoritative pose & fixed-length kinematics driven by `./poses.ts`.
 * - Fixed-length 2-segment articulated arms (upper arm 14px + forearm 15px): ZERO limb stretching.
 * - Consistent SVG pivot coordinates via `<g transform="translate(cx cy)">` with `transformOrigin: "0px 0px"`.
 * - Volume-preserving subtle squash & stretch strictly inside [0.95, 1.05].
 * - Physical z-ordered props: back arm behind torso on reach; front paws rendered IN FRONT of paper edges.
 * - Preserves 100% compatibility with all 8 species, 6 accent colors, 10 base accessories,
 *   and full buddy3 wardrobe (Garment, Headwear, Finishing, Glints, dyes, textures, eyes).
 */

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { BuddyAccessory, CompanionColor, CompanionKind } from "../data";
import { useWardrobe, bodies } from "../buddy3/wardrobe";
import { Garment, Headwear, Finishing, Glints } from "../buddy3/Layers";
import {
  ANATOMY,
  resolveBuddyPose,
  type ArmPose,
} from "./poses";
import {
  allowsOpenMouth,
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
  fox: "Cáo Mây",
  owl: "Cú Mơ",
  cat: "Mèo Mít",
  rabbit: "Thỏ Bông",
  panda: "Gấu Trúc",
  dragon: "Rồng Đậu",
  axolotl: "Kỳ giông Đào",
  penguin: "Cánh Cụt Băng",
};

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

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

interface ArticulatedArmProps {
  side: "left" | "right";
  arm: ArmPose;
  fill: string;
  stroke: string;
  state: BuddyState;
  reduced: boolean;
}

/**
 * Fixed-length 2-segment articulated arm (shoulder -> elbow -> wrist/paw).
 * Segment lengths never change across poses — eliminating limb stretching & teleportation.
 */
function ArticulatedArm({
  side,
  arm,
  fill,
  stroke,
  state,
  reduced,
}: ArticulatedArmProps) {
  const shoulder =
    side === "left" ? ANATOMY.leftShoulder : ANATOMY.rightShoulder;

  // Subtle secondary elbow motion for lively poses while preserving exact segment length
  const elbowAnimate = (() => {
    if (reduced) return { rotate: arm.elbowDeg };
    if (side === "right" && state === "waving") {
      return { rotate: [arm.elbowDeg - 16, arm.elbowDeg + 18, arm.elbowDeg - 16] };
    }
    if (state === "dragging_nav") {
      return { rotate: [arm.elbowDeg, arm.elbowDeg + (side === "left" ? 6 : -6), arm.elbowDeg] };
    }
    if (state === "happy") {
      return { rotate: [arm.elbowDeg - 8, arm.elbowDeg + 10, arm.elbowDeg - 8] };
    }
    if (state === "talking") {
      return { rotate: [arm.elbowDeg, arm.elbowDeg + (side === "left" ? -5 : 5), arm.elbowDeg] };
    }
    return { rotate: arm.elbowDeg };
  })();

  const elbowLoop =
    !reduced &&
    ((side === "right" && state === "waving") ||
      state === "dragging_nav" ||
      state === "happy" ||
      state === "talking");

  const transitionDuration = reduced
    ? 0.12
    : state === "scared_freeze"
      ? 0.14
      : state === "unfolding_paper" || state === "folding_paper"
        ? 0.3
        : 0.34;

  return (
    <g
      className={`b2-arm b2-arm-${side}`}
      data-arm-side={side}
      data-behind-torso={arm.behindTorso ? "true" : "false"}
      transform={`translate(${shoulder.x} ${shoulder.y})`}
    >
      <motion.g
        initial={false}
        animate={{ rotate: arm.shoulderDeg }}
        transition={{ duration: transitionDuration, ease: SMOOTH_EASE }}
        style={{ transformOrigin: "0px 0px" }}
      >
        {/* Fixed upper arm segment (14px) */}
        <rect
          x="-5.4"
          y="-4.5"
          width="10.8"
          height={ANATOMY.upperArmLength + 6.5}
          rx="5.4"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.4"
        />

        {/* Elbow joint pivot at exact (0, upperArmLength) */}
        <g transform={`translate(0 ${ANATOMY.upperArmLength})`}>
          <motion.g
            initial={false}
            animate={elbowAnimate}
            transition={
              elbowLoop
                ? {
                    duration: state === "waving" ? 0.56 : state === "dragging_nav" ? 0.42 : 0.72,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }
                : { duration: transitionDuration, ease: SMOOTH_EASE }
            }
            style={{ transformOrigin: "0px 0px" }}
          >
            {/* Fixed forearm segment (15px) */}
            <rect
              x="-4.8"
              y="-3.5"
              width="9.6"
              height={ANATOMY.forearmLength + 4.5}
              rx="4.8"
              fill={fill}
              stroke={stroke}
              strokeWidth="1.35"
            />

            {/* Wrist / Paw joint pivot at exact (0, forearmLength) */}
            <g transform={`translate(0 ${ANATOMY.forearmLength})`}>
              <motion.g
                initial={false}
                animate={{ rotate: arm.wristDeg }}
                transition={{ duration: transitionDuration, ease: SMOOTH_EASE }}
                style={{ transformOrigin: "0px 0px" }}
              >
                <ellipse
                  cx="0"
                  cy="1"
                  rx="6.2"
                  ry="5.4"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.35"
                />
                {/* Soft inner paw pad accent */}
                <ellipse
                  cx="0"
                  cy="1.5"
                  rx="3.1"
                  ry="2.4"
                  fill="#FFF4E4"
                  opacity="0.55"
                />
              </motion.g>
            </g>
          </motion.g>
        </g>
      </motion.g>
    </g>
  );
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
  const systemReduce = useReducedMotion();
  const reduced = Boolean(reducedMotionProp || systemReduce);
  const { look } = useWardrobe();

  const accent = ACCENTS[color] ?? ACCENTS.mint;
  const bodyColors =
    bodies[look.body].shades ?? SPECIES_SHADES[kind] ?? SPECIES_SHADES.fox;
  const hasCustomBody = look.body !== "original";

  const primaryHat = ["beret", "bow", "sprout", "crown"].includes(accessory);
  const showBaseAccessory = !(
    (primaryHat && look.hat !== "none") ||
    (accessory === "glasses" && look.glasses !== "none") ||
    (accessory === "satchel" && look.bag !== "none")
  );

  const pose = resolveBuddyPose(state, pointDirection);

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

  // Body animation: clean pose-to-pose transitions + subtle secondary motion (strictly within [0.95, 1.05])
  const bodyAnimate = (() => {
    const b = pose.body;
    if (reduced) {
      return {
        x: b.x,
        y: b.y,
        rotate: b.rotate,
        scaleX: b.scaleX,
        scaleY: b.scaleY,
      };
    }
    switch (state) {
      case "idle":
        return {
          x: 0,
          y: [0, -1.8, 0],
          rotate: [0, -0.5, 0.5, 0],
          scaleX: [1, 0.992, 1],
          scaleY: [1, 1.008, 1],
        };
      case "peeking":
        return {
          x: b.x,
          y: [b.y, b.y - 1.5, b.y],
          rotate: [b.rotate, b.rotate + 1.5, b.rotate],
          scaleX: 1,
          scaleY: 1,
        };
      case "scared_freeze":
        // Abrupt tense freeze + subtle nervous micro-tremble (±1.1px, NO violent shake or scale jitter)
        return {
          x: [0, -1.1, 1.1, -0.8, 0.8, 0],
          y: b.y,
          rotate: b.rotate,
          scaleX: b.scaleX,
          scaleY: b.scaleY,
        };
      case "nervous":
        return {
          x: [-0.9, 0.9, -0.9],
          y: b.y,
          rotate: [-0.6, 0.6, -0.6],
          scaleX: b.scaleX,
          scaleY: b.scaleY,
        };
      case "dragging_nav":
        // Rhythmic deliberate pulling effort
        return {
          x: [b.x - 1, b.x + 2, b.x - 1],
          y: [b.y, b.y + 1, b.y],
          rotate: [b.rotate - 1.5, b.rotate + 1.5, b.rotate - 1.5],
          scaleX: b.scaleX,
          scaleY: b.scaleY,
        };
      case "happy":
        return {
          x: 0,
          y: [0, -6, 0],
          rotate: [-1.5, 1.5, -1.5],
          scaleX: [1, 0.97, 1.02, 1],
          scaleY: [1, 1.03, 0.98, 1],
        };
      case "reading_paper":
        return {
          x: 0,
          y: [0, -1, 0],
          rotate: [-0.6, 0.6, -0.6],
          scaleX: 1,
          scaleY: 1,
        };
      case "talking":
        return {
          x: 0,
          y: actualMouthOpen ? -1.8 : 0,
          rotate: actualMouthOpen ? (mouthVariant === 2 ? 1.2 : -0.8) : 0,
          scaleX: actualMouthOpen ? 0.99 : 1,
          scaleY: actualMouthOpen ? 1.01 : 1,
        };
      case "sleeping":
        return {
          x: 0,
          y: [b.y, b.y + 1.6, b.y],
          rotate: [b.rotate, b.rotate + 0.8, b.rotate],
          scaleX: [1.01, 1.03, 1.01],
          scaleY: [0.99, 0.97, 0.99],
        };
      default:
        return {
          x: b.x,
          y: b.y,
          rotate: b.rotate,
          scaleX: b.scaleX,
          scaleY: b.scaleY,
        };
    }
  })();

  const bodyTransition = (() => {
    if (reduced) return { duration: 0.14 };
    switch (state) {
      case "idle":
      case "peeking":
        return { duration: 3.6, repeat: Infinity, ease: "easeInOut" as const };
      case "scared_freeze":
        return { duration: 0.28, repeat: Infinity, ease: "linear" as const };
      case "nervous":
        return { duration: 0.42, repeat: Infinity, ease: "easeInOut" as const };
      case "dragging_nav":
        return { duration: 0.44, repeat: Infinity, ease: "easeInOut" as const };
      case "happy":
        return { duration: 0.85, repeat: Infinity, ease: "easeInOut" as const };
      case "reading_paper":
        return { duration: 2.2, repeat: Infinity, ease: "easeInOut" as const };
      case "talking":
        return { duration: 0.08, ease: "easeOut" as const };
      case "sleeping":
        return { duration: 3.4, repeat: Infinity, ease: "easeInOut" as const };
      default:
        return { duration: 0.34, ease: SMOOTH_EASE };
    }
  })();

  // Head secondary follow-through around exact neck pivot (160, 182)
  const headAnimate = (() => {
    const h = pose.head;
    if (reduced) return { x: h.x, y: h.y, rotate: h.rotate };
    if (state === "reading_paper") {
      return {
        x: h.x,
        y: h.y,
        rotate: [-1.4, 1.4, -1.4],
      };
    }
    if (state === "talking") {
      return {
        x: h.x,
        y: actualMouthOpen ? h.y - 0.8 : h.y,
        rotate: actualMouthOpen ? 1.4 : -0.6,
      };
    }
    if (state === "idle") {
      return {
        x: 0,
        y: 0,
        rotate: [0, 1.2, -1, 0],
      };
    }
    if (state === "sleeping") {
      return {
        x: h.x,
        y: h.y,
        rotate: [h.rotate, h.rotate + 1.5, h.rotate],
      };
    }
    return { x: h.x, y: h.y, rotate: h.rotate };
  })();

  const headTransition = reduced
    ? { duration: 0.12 }
    : state === "reading_paper"
      ? { duration: 2.0, repeat: Infinity, ease: "easeInOut" as const }
      : state === "idle"
        ? { duration: 4.4, repeat: Infinity, ease: "easeInOut" as const }
        : state === "sleeping"
          ? { duration: 3.4, repeat: Infinity, ease: "easeInOut" as const }
          : state === "talking"
            ? { duration: 0.09, ease: "easeOut" as const }
            : { duration: 0.34, ease: SMOOTH_EASE };

  // Pupil tracking coordinates (relative to eye center)
  const pupilAnimate = (() => {
    const p = pose.pupils;
    if (reduced) return { x: p.x, y: p.y, scale: p.scale };
    if (state === "reading_paper") {
      // Smooth line-by-line eye scan across the unfolded study note
      return {
        x: [-3.8, 0, 3.8, -3.8, 0, 3.8],
        y: [3.8, 3.8, 3.8, 5.2, 5.2, 5.2],
        scale: p.scale,
      };
    }
    if (state === "scared_freeze") {
      // Natural startled sideways glances with contracted pupils
      return {
        x: [0, -3.6, -3.6, 3.6, 3.6, -2.5, 0],
        y: [0, -0.5, -0.5, -0.5, -0.5, 0, 0],
        scale: p.scale,
      };
    }
    if (state === "nervous") {
      return {
        x: [-3, 3, -3],
        y: [0.5, 0, 0.5],
        scale: p.scale,
      };
    }
    if (state === "idle") {
      // Calm natural saccades
      return {
        x: [0, 0, 2.8, 2.8, -2.4, -2.4, 0],
        y: [0, 0, -0.6, -0.6, 0.4, 0.4, 0],
        scale: 1,
      };
    }
    return { x: p.x, y: p.y, scale: p.scale };
  })();

  const pupilTransition = reduced
    ? { duration: 0.1 }
    : state === "reading_paper"
      ? { duration: 1.85, repeat: Infinity, ease: "easeInOut" as const }
      : state === "scared_freeze"
        ? { duration: 1.35, repeat: Infinity, ease: "easeInOut" as const }
        : state === "nervous"
          ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" as const }
          : state === "idle"
            ? { duration: 6.2, repeat: Infinity, ease: "easeInOut" as const }
            : { duration: 0.24, ease: SMOOTH_EASE };

  const bodyGradId = `b2-body-${uid}`;
  const blushId = `b2-blush-${uid}`;
  const scarfId = `b2-scarf-${uid}`;
  const irisId = `b2-iris-${uid}`;
  const titleId = `b2-title-${uid}`;

  const armFill =
    kind === "owl" || kind === "penguin"
      ? bodyColors[1]
      : kind === "panda"
        ? "#44534D"
        : `url(#${bodyGradId})`;
  const armStroke = kind === "panda" ? "#2e3934" : bodyColors[1];

  const renderPaperProp = () => {
    const p = pose.paper;
    if (!p.visible) return null;
    const isReading = state === "reading_paper";
    return (
      <g
        className="b2-paper-prop"
        data-paper-stage={state}
        data-paper-behind={p.behindTorso ? "true" : "false"}
        transform={`translate(${ANATOMY.paperCenter.x} ${ANATOMY.paperCenter.y})`}
      >
        <motion.g
          initial={{
            x: p.behindTorso ? 44 : 18,
            y: 12,
            rotate: 14,
            scaleX: 0.34,
            scaleY: 0.72,
            opacity: 0.2,
          }}
          animate={
            isReading && !reduced
              ? {
                  x: p.x,
                  y: [p.y, p.y - 1.1, p.y],
                  rotate: [-0.8, 0.8, -0.8],
                  scaleX: p.scaleX,
                  scaleY: p.scaleY,
                  opacity: p.opacity,
                }
              : {
                  x: p.x,
                  y: p.y,
                  rotate: p.rotate,
                  scaleX: p.scaleX,
                  scaleY: p.scaleY,
                  opacity: p.opacity,
                }
          }
          transition={
            isReading && !reduced
              ? { duration: 2.1, repeat: Infinity, ease: "easeInOut" }
              : { duration: reduced ? 0.12 : 0.3, ease: SMOOTH_EASE }
          }
          style={{ transformOrigin: "0px 0px" }}
        >
          {/* Compact cream note sheet spanning x: -29..29, y: -24..24 around (160, 214) -> x: 131..189 */}
          <rect
            x="-29"
            y="-24"
            width="58"
            height="48"
            rx="5"
            fill="#fffdf5"
            stroke="#9e8c6e"
            strokeWidth="2.2"
          />
          {/* Center fold crease */}
          <line
            x1="0"
            y1="-22"
            x2="0"
            y2="22"
            stroke="#e4d8be"
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          {/* Clean study note lines */}
          <g stroke="#8aa191" strokeWidth="2.1" strokeLinecap="round">
            <line x1="-22" y1="-13" x2="-5" y2="-13" />
            <line x1="5" y1="-13" x2="22" y2="-13" />
            <line x1="-22" y1="-4" x2="-6" y2="-4" />
            <line x1="5" y1="-4" x2="21" y2="-4" />
            <line x1="-22" y1="5" x2="-4" y2="5" />
            <line x1="5" y1="5" x2="18" y2="5" />
            <line x1="-22" y1="14" x2="-8" y2="14" />
          </g>
          {/* Subtle focus check mark */}
          <circle cx="17" cy="14" r="4.8" fill="#2f7d57" opacity="0.2" />
          <path
            d="M14.5 14 l1.8 1.8 3.2 -3.4"
            fill="none"
            stroke="#2f7d57"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.g>
      </g>
    );
  };

  const renderFace = (eyeY = 139, eyeX = 31) => {
    const eyesHappyClosed =
      (state === "happy" ||
        expression === "happy" ||
        expression === "relieved") &&
      state !== "reading_paper" &&
      state !== "unfolding_paper" &&
      !isScaredOrNervous;
    const eyesSleepClosed = state === "sleeping" || expression === "sleeping";
    const eyesEmbarrassedSquint =
      state === "embarrassed_hide" || expression === "embarrassed";
    const eyesWide =
      isScaredOrNervous || state === "surprised" || expression === "surprised";

    return (
      <g className="b2-face">
        {/* Cheeks / blush */}
        <ellipse
          cx={160 - eyeX - 12}
          cy={eyeY + 19}
          rx={eyesEmbarrassedSquint ? 17 : 13.5}
          ry={eyesEmbarrassedSquint ? 9.5 : 7.8}
          fill={`url(#${blushId})`}
          opacity={eyesEmbarrassedSquint ? 1 : 0.85}
        />
        <ellipse
          cx={160 + eyeX + 12}
          cy={eyeY + 19}
          rx={eyesEmbarrassedSquint ? 17 : 13.5}
          ry={eyesEmbarrassedSquint ? 9.5 : 7.8}
          fill={`url(#${blushId})`}
          opacity={eyesEmbarrassedSquint ? 1 : 0.85}
        />

        {/* Wardrobe facial textures */}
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

        {/* Articulated Eyebrows Layer (smooth pose-to-pose transitions around each brow center) */}
        <g
          className="b2-eyebrows"
          fill="none"
          stroke="#5c4743"
          strokeWidth="3.1"
          strokeLinecap="round"
        >
          <g transform={`translate(${160 - eyeX} ${eyeY - 17})`}>
            <motion.g
              initial={false}
              animate={{
                y: pose.brows.leftY,
                rotate: pose.brows.leftRot,
                opacity: eyesSleepClosed ? 0.45 : 0.88,
              }}
              transition={{ duration: reduced ? 0.1 : 0.24, ease: SMOOTH_EASE }}
              style={{ transformOrigin: "0px 0px" }}
            >
              <path d="M-9 1 Q0 -4.5 9 0.5" />
            </motion.g>
          </g>
          <g transform={`translate(${160 + eyeX} ${eyeY - 17})`}>
            <motion.g
              initial={false}
              animate={{
                y: pose.brows.rightY,
                rotate: pose.brows.rightRot,
                opacity: eyesSleepClosed ? 0.45 : 0.88,
              }}
              transition={{ duration: reduced ? 0.1 : 0.24, ease: SMOOTH_EASE }}
              style={{ transformOrigin: "0px 0px" }}
            >
              <path d="M-9 0.5 Q0 -4.5 9 1" />
            </motion.g>
          </g>
        </g>

        {/* Independent Eyes, Pupils & Eyelids Layer */}
        {eyesSleepClosed ? (
          <g fill="none" stroke="#574447" strokeWidth="4" strokeLinecap="round">
            {[-1, 1].map((k) => (
              <path
                key={k}
                d={`M${150 + k * eyeX} ${eyeY + 2} q10 10 20 0`}
              />
            ))}
          </g>
        ) : eyesHappyClosed ? (
          <g fill="none" stroke="#574447" strokeWidth="4.2" strokeLinecap="round">
            {[-1, 1].map((k) => (
              <path
                key={k}
                d={`M${150 + k * eyeX} ${eyeY + 3} q10 -13 20 0`}
              />
            ))}
          </g>
        ) : eyesEmbarrassedSquint ? (
          <g
            fill="none"
            stroke="#574447"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={`M${151 - eyeX} ${eyeY - 5} l14 6 -14 6`} />
            <path d={`M${169 + eyeX} ${eyeY - 5} l-14 6 14 6`} />
          </g>
        ) : (
          <g className="b2-eyes">
            {[-1, 1].map((k) => {
              const ex = 160 + k * eyeX;
              const ey = eyeY;
              if (k === 1 && state === "waving") {
                return (
                  <path
                    key={k}
                    d={`M${ex - 10} ${ey + 2} q10 -11 20 0`}
                    fill="none"
                    stroke="#574447"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                );
              }
              return (
                <g key={k} transform={`translate(${ex} ${ey})`}>
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={eyesWide ? 14.2 : 12}
                    ry={eyesWide ? 16 : 13.5}
                    fill={eyesWide ? "#ffffff" : "#fffaf2"}
                    stroke="#574447"
                    strokeWidth={eyesWide ? 2.4 : 1.6}
                  />
                  <motion.g
                    initial={false}
                    animate={pupilAnimate}
                    transition={pupilTransition}
                    style={{ transformOrigin: "0px 0px" }}
                  >
                    <ellipse
                      cx="0"
                      cy="0"
                      rx="9.4"
                      ry={eyesWide ? 10.2 : 11}
                      fill={`url(#${irisId})`}
                    />
                    {look.eyes === "button" ? (
                      <path
                        d="m-4 -4 8 8m-8 0 8-8"
                        stroke="#e8c5a4"
                        strokeWidth="1.8"
                      />
                    ) : look.eyes === "star" ? (
                      <path
                        d="m-1 -8 2 4 4 1-4 2-1 4-2-4-4-2 4-1Z"
                        fill="#fff5de"
                      />
                    ) : (
                      <>
                        <ellipse
                          cx="-3"
                          cy="-4.5"
                          rx={eyesWide ? 2.2 : 3.2}
                          ry={eyesWide ? 2.2 : 2.8}
                          fill="#ffffff"
                        />
                        <circle cx="3.5" cy="2.5" r="1.4" fill="#fff8e8" />
                      </>
                    )}
                  </motion.g>
                  {/* Natural blink (suppressed during wide-eyed shock) */}
                  {!reduced && !eyesWide && (
                    <motion.path
                      d="M-12 -2 Q0 7 12 -2"
                      fill="none"
                      stroke="#574447"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      initial={{ opacity: 0, scaleY: 0.2 }}
                      animate={{
                        opacity: [0, 0, 1, 0, 0],
                        scaleY: [0.2, 0.2, 1.04, 0.2, 0.2],
                      }}
                      transition={{
                        duration: 4.6,
                        times: [0, 0.91, 0.945, 0.98, 1],
                        repeat: Infinity,
                      }}
                      style={{ transformOrigin: "0px 0px" }}
                    />
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* Small nose for mammals */}
        {kind !== "owl" && kind !== "penguin" && kind !== "axolotl" && (
          <path
            d={`M156 ${eyeY + 14} Q160 ${eyeY + 11.5} 164 ${eyeY + 14} Q163 ${eyeY + 18.5} 160 ${eyeY + 18.5} Q157 ${eyeY + 18} 156 ${eyeY + 14}`}
            fill="#655044"
          />
        )}

        {/* Expressive Mouth Layer */}
        <g className="b2-mouth" data-mouth={mouthMode}>
          {isScaredOrNervous ? (
            /* STRICT REQUIREMENT: CLOSED squiggly wavy mouth (never opens when scared!) */
            <motion.path
              d={`M144 ${eyeY + 26} q3.8 -4.2 6.4 0 t6.4 0 t6.4 0 t6.4 0 t6.4 0`}
              fill="none"
              stroke="#4d3938"
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={
                reduced ? { x: 0 } : { x: [-0.9, 0.9, -0.7, 0.7, 0] }
              }
              transition={{ duration: 0.22, repeat: Infinity }}
            />
          ) : state === "surprised" || expression === "surprised" ? (
            <ellipse
              cx="160"
              cy={eyeY + 26}
              rx="5.6"
              ry="7"
              fill="#7c4f4b"
              stroke="#4d3938"
              strokeWidth="1.6"
            />
          ) : state === "confused" || expression === "confused" ? (
            <path
              d={`M151 ${eyeY + 26} q5 -4 9 0 t9 -1`}
              fill="none"
              stroke="#5c4640"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          ) : state === "embarrassed_hide" || expression === "embarrassed" ? (
            <path
              d={`M153 ${eyeY + 26} q7 -4 14 0`}
              fill="none"
              stroke="#5c4640"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          ) : state === "sleeping" || expression === "sleeping" ? (
            <ellipse cx="160" cy={eyeY + 26} rx="3.8" ry="3" fill="#8b625a" />
          ) : actualMouthOpen ? (
            mouthVariant === 2 ? (
              <g>
                <path
                  d={`M149 ${eyeY + 22} Q160 ${eyeY + 20} 171 ${eyeY + 22} Q170 ${eyeY + 35} 160 ${eyeY + 35} Q150 ${eyeY + 35} 149 ${eyeY + 22} Z`}
                  fill="#834849"
                  stroke="#57403c"
                  strokeWidth="1.8"
                />
                <ellipse
                  cx="160"
                  cy={eyeY + 32}
                  rx="5.5"
                  ry="2.6"
                  fill="#d97b84"
                />
              </g>
            ) : mouthVariant === 0 ? (
              <ellipse
                cx="160"
                cy={eyeY + 26}
                rx="5.2"
                ry="5.8"
                fill="#834849"
                stroke="#57403c"
                strokeWidth="1.8"
              />
            ) : (
              <path
                d={`M151 ${eyeY + 23} Q160 ${eyeY + 21} 169 ${eyeY + 23} Q167 ${eyeY + 32} 160 ${eyeY + 32} Q153 ${eyeY + 32} 151 ${eyeY + 23} Z`}
                fill="#834849"
                stroke="#57403c"
                strokeWidth="1.8"
              />
            )
          ) : state === "happy" ||
            expression === "happy" ||
            expression === "relieved" ? (
            <path
              d={`M148 ${eyeY + 23} Q160 ${eyeY + 34} 172 ${eyeY + 23}`}
              fill="none"
              stroke="#5c4640"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : kind === "owl" || kind === "penguin" ? (
            <path
              d={`M152 ${eyeY + 17} Q160 ${eyeY + 12} 168 ${eyeY + 17} L160 ${eyeY + 28}Z`}
              fill="#DFA46F"
            />
          ) : (
            <path
              d={`M160 ${eyeY + 19} v4 m-8 1 q4 6 8 0 q4 6 8 0`}
              fill="none"
              stroke="#655044"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          )}
        </g>
      </g>
    );
  };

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
            <path
              d="M115 81Q145 85 189 77L187 85Q145 96 117 88Z"
              fill="#783f39"
            />
          </g>
        );
      case "headphones":
        return (
          <g fill={accent.dark} stroke="#455856" strokeWidth="3.5">
            <path d="M92 136C81 59 232 55 228 136" fill="none" strokeWidth="10" />
            <rect
              x="85"
              y="117"
              width="20"
              height="43"
              rx="9"
              transform="rotate(-8 95 139)"
            />
            <rect
              x="215"
              y="117"
              width="20"
              height="43"
              rx="9"
              transform="rotate(8 225 139)"
            />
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
            <path
              d="M0 0Q-29-25-26 0Q-29 25 0 0Q29-25 26 0Q29 25 0 0"
              fill={accent.dark}
            />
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

  return (
    <svg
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
        <radialGradient id={bodyGradId} cx="36%" cy="23%" r="85%">
          <stop stopColor={bodyColors[0]} />
          <stop offset=".52" stopColor={bodyColors[0]} />
          <stop offset="1" stopColor={bodyColors[1]} />
        </radialGradient>
        <radialGradient id={blushId}>
          <stop stopColor="#e58f89" stopOpacity=".92" />
          <stop offset=".62" stopColor="#efaea1" stopOpacity=".62" />
          <stop offset="1" stopColor="#efa996" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={scarfId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={accent.light} />
          <stop offset="1" stopColor={accent.dark} />
        </linearGradient>
      </defs>

      {/* Subtle motion trail only during graceful flight */}
      {isAirborne && !reduced && (
        <g
          stroke={accent.dark}
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.42"
        >
          <path d="M52 122 h22" />
          <path d="M44 150 h26" />
        </g>
      )}

      {/* Ground shadow centered at (160, 269) */}
      <g transform="translate(160 269)">
        <motion.ellipse
          cx="0"
          cy="0"
          rx="54"
          ry="8.5"
          fill="#243a2d"
          initial={{ opacity: 0.14, scaleX: 1 }}
          animate={
            reduced
              ? { opacity: 0.14, scaleX: 1 }
              : isAirborne
                ? { opacity: 0.05, scaleX: 0.65 }
                : state === "happy"
                  ? { opacity: [0.15, 0.09, 0.15], scaleX: [1, 0.86, 1] }
                  : { opacity: [0.14, 0.12, 0.14], scaleX: [1, 0.96, 1] }
          }
          transition={{
            duration: state === "happy" ? 0.85 : 3.6,
            repeat: isAirborne ? 0 : Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "0px 0px" }}
        />
      </g>

      {/* Articulated Body Group pivoted cleanly at ground/feet center (160, 254) */}
      <g transform={`translate(${ANATOMY.bodyPivot.x} ${ANATOMY.bodyPivot.y})`}>
        <motion.g
          initial={false}
          animate={bodyAnimate}
          transition={bodyTransition}
          style={{ transformOrigin: "0px 0px" }}
        >
          <g
            transform={`translate(${-ANATOMY.bodyPivot.x} ${-ANATOMY.bodyPivot.y})`}
          >
            {/* 1. Tail / Back Wings Layer */}
            {kind === "fox" && (
              <g transform="translate(212 228)">
                <motion.g
                  initial={false}
                  animate={
                    reduced
                      ? { rotate: 0 }
                      : {
                          rotate:
                            state === "happy"
                              ? [-6, 10, -6]
                              : isScaredOrNervous
                                ? [-2, 2, -2]
                                : [-2.5, 3.5, -2.5],
                        }
                  }
                  transition={{
                    duration:
                      state === "happy"
                        ? 0.55
                        : isScaredOrNervous
                          ? 0.25
                          : 2.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  style={{ transformOrigin: "0px 0px" }}
                >
                  <g transform="translate(-212 -228)">
                    <path
                      d="M214 241 C273 247 290 184 250 157 C262 191 225 193 205 214Z"
                      fill={`url(#${bodyGradId})`}
                    />
                    <path
                      d="M250 157 C270 171 277 192 267 214 C252 216 238 207 235 195 C250 188 256 174 250 157Z"
                      fill="#FFF1DA"
                    />
                  </g>
                </motion.g>
              </g>
            )}
            {kind === "cat" && (
              <g transform="translate(204 242)">
                <motion.path
                  d="M0 0 C58 11 67 -39 44 -46"
                  fill="none"
                  stroke="#BCAE9E"
                  strokeWidth="20"
                  strokeLinecap="round"
                  initial={false}
                  animate={reduced ? { rotate: 0 } : { rotate: [-3.5, 5, -3.5] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                  style={{ transformOrigin: "0px 0px" }}
                />
              </g>
            )}
            {kind === "dragon" && (
              <>
                <path
                  d="M202 230Q281 246 263 182Q245 207 220 204Z"
                  fill="#79A595"
                />
                <g transform="translate(160 198)">
                  <motion.path
                    d="M-48 -3Q-97 -46 -102 1L-76 -1L-81 24Z M48 -3Q97 -46 102 1L76 -1L81 24Z"
                    fill="#BDD7BE"
                    stroke="#7EA58A"
                    strokeWidth="3"
                    initial={false}
                    animate={
                      reduced
                        ? { scaleY: 1 }
                        : isAirborne
                          ? { scaleY: [1, 0.85, 1.08, 1] }
                          : { scaleY: [1, 1.03, 1] }
                    }
                    transition={{
                      duration: isAirborne ? 0.4 : 2.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    style={{ transformOrigin: "0px 0px" }}
                  />
                </g>
              </>
            )}
            {kind === "axolotl" && (
              <path
                d="M192 243Q227 221 224 198Q245 202 240 221Q258 214 259 194Q273 257 192 253Z"
                fill="#e89da3"
                stroke="#c97e88"
                strokeWidth="2"
              />
            )}
            {kind === "rabbit" && (
              <ellipse cx="236" cy="221" rx="20" ry="20" fill="#FFF7EF" />
            )}

            {/* 2. Back Arms (rendered behind torso when reaching behind back) */}
            {pose.leftArm.behindTorso && (
              <ArticulatedArm
                side="left"
                arm={pose.leftArm}
                fill={armFill}
                stroke={armStroke}
                state={state}
                reduced={reduced}
              />
            )}
            {pose.rightArm.behindTorso && (
              <ArticulatedArm
                side="right"
                arm={pose.rightArm}
                fill={armFill}
                stroke={armStroke}
                state={state}
                reduced={reduced}
              />
            )}

            {/* 3. Back Paper (peeking at right paw behind hip during reach) */}
            {pose.paper.visible && pose.paper.behindTorso && renderPaperProp()}

            {/* 4. Torso, Belly, Wardrobe Garment, Scarf & Feet */}
            <ellipse
              cx="160"
              cy="213"
              rx={kind === "owl" ? 61 : kind === "panda" ? 55 : 51}
              ry={kind === "owl" ? 60 : 47}
              fill={
                kind === "panda"
                  ? "#44534D"
                  : kind === "rabbit"
                    ? hasCustomBody
                      ? bodyColors[0]
                      : "#EEDFD9"
                    : kind === "dragon"
                      ? hasCustomBody
                        ? bodyColors[0]
                        : "#8CBAA4"
                      : `url(#${bodyGradId})`
              }
            />
            <ellipse
              cx="160"
              cy="218"
              rx={kind === "owl" ? 38 : 31}
              ry={kind === "owl" ? 41 : 33}
              fill={
                kind === "dragon"
                  ? "#E5EAC6"
                  : kind === "owl"
                    ? "#F6EBD9"
                    : "#FFF4E4"
              }
            />

            <Garment look={look} />

            {/* Scarf */}
            <path
              d="M130 183 Q160 193 190 183 L190 196 Q160 208 130 196Z"
              fill={`url(#${scarfId})`}
            />
            <path
              d="M178 196 L195 195 L201 225 Q191 231 180 225Z"
              fill={`url(#${scarfId})`}
            />

            {/* Feet */}
            <ellipse
              cx="134"
              cy="254"
              rx="18"
              ry="11"
              fill={
                kind === "owl" || kind === "penguin" ? "#DFA46F" : bodyColors[1]
              }
            />
            <ellipse
              cx="186"
              cy="254"
              rx="18"
              ry="11"
              fill={
                kind === "owl" || kind === "penguin" ? "#DFA46F" : bodyColors[1]
              }
            />

            {/* 5. Articulated Head Group pivoted cleanly at neck (160, 182) */}
            <g
              transform={`translate(${ANATOMY.headPivot.x} ${ANATOMY.headPivot.y})`}
            >
              <motion.g
                initial={false}
                animate={headAnimate}
                transition={headTransition}
                style={{ transformOrigin: "0px 0px" }}
              >
                <g
                  transform={`translate(${-ANATOMY.headPivot.x} ${-ANATOMY.headPivot.y})`}
                >
                  {/* Species Head Silhouettes & Ears */}
                  {kind === "fox" && (
                    <>
                      <path
                        d="M119 108 C99 92 96 57 99 40 C122 43 144 61 150 82Z"
                        fill={`url(#${bodyGradId})`}
                      />
                      <path
                        d="M201 108 C221 92 224 57 221 40 C198 43 176 61 170 82Z"
                        fill={`url(#${bodyGradId})`}
                      />
                      <path
                        d="M116 89 C107 76 106 62 107 54 C122 61 131 72 134 84Z"
                        fill="#B87258"
                      />
                      <path
                        d="M204 89 C213 76 214 62 213 54 C198 61 189 72 186 84Z"
                        fill="#B87258"
                      />
                      <path
                        d="M87 131 C87 94 116 76 160 78 C204 76 233 94 233 131 C233 177 201 192 160 192 C119 192 87 177 87 131Z"
                        fill={`url(#${bodyGradId})`}
                      />
                      <path
                        d="M87 135 C108 132 133 141 160 164 C187 141 212 132 233 135 C231 176 198 192 160 192 C122 192 89 176 87 135Z"
                        fill="#FFF1DA"
                      />
                    </>
                  )}
                  {kind === "owl" && (
                    <>
                      <path
                        d="M97 110 L96 63 Q124 65 141 83 Q160 77 179 83 Q196 65 224 63 L223 110 C246 156 213 192 160 194 C107 192 74 156 97 110Z"
                        fill={`url(#${bodyGradId})`}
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
                        fill={`url(#${bodyGradId})`}
                      />
                      <path
                        d="M112 91 L113 68 L134 85Z M186 85 L207 68 L208 91Z"
                        fill="#D9AA9E"
                      />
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
                      <ellipse
                        cx="126"
                        cy="73"
                        rx="20"
                        ry="62"
                        fill={hasCustomBody ? bodyColors[0] : "#EFE1DA"}
                        transform="rotate(-12 126 73)"
                      />
                      <ellipse
                        cx="194"
                        cy="73"
                        rx="20"
                        ry="62"
                        fill={hasCustomBody ? bodyColors[0] : "#EFE1DA"}
                        transform="rotate(12 194 73)"
                      />
                      <ellipse
                        cx="126"
                        cy="66"
                        rx="10"
                        ry="42"
                        fill="#E8B7BA"
                        transform="rotate(-12 126 73)"
                      />
                      <ellipse
                        cx="194"
                        cy="66"
                        rx="10"
                        ry="42"
                        fill="#E8B7BA"
                        transform="rotate(12 194 73)"
                      />
                      <ellipse
                        cx="160"
                        cy="138"
                        rx="69"
                        ry="59"
                        fill={hasCustomBody ? bodyColors[0] : "#FFF4E9"}
                      />
                    </>
                  )}
                  {kind === "panda" && (
                    <>
                      <circle cx="111" cy="85" r="25" fill="#44534D" />
                      <circle cx="209" cy="85" r="25" fill="#44534D" />
                      <ellipse
                        cx="160"
                        cy="135"
                        rx="74"
                        ry="62"
                        fill={hasCustomBody ? bodyColors[0] : "#FFF9EB"}
                      />
                      <ellipse
                        cx="129"
                        cy="137"
                        rx="20"
                        ry="25"
                        fill="#65746B"
                        transform="rotate(22 129 137)"
                      />
                      <ellipse
                        cx="191"
                        cy="137"
                        rx="20"
                        ry="25"
                        fill="#65746B"
                        transform="rotate(-22 191 137)"
                      />
                    </>
                  )}
                  {kind === "dragon" && (
                    <>
                      <path
                        d="M113 102L108 58L133 86 M187 86L212 58L207 102"
                        fill="#DCC698"
                      />
                      <ellipse
                        cx="160"
                        cy="137"
                        rx="70"
                        ry="61"
                        fill={hasCustomBody ? bodyColors[0] : "#A6CDB5"}
                      />
                      <path
                        d="M148 79L161 57L174 79 M153 64L160 47L169 64"
                        fill="#77A18B"
                      />
                      <ellipse cx="160" cy="165" rx="36" ry="22" fill="#CBE0BC" />
                    </>
                  )}
                  {kind === "axolotl" && (
                    <>
                      {[false, true].map((mirror) => (
                        <g
                          key={String(mirror)}
                          transform={
                            mirror ? "translate(320 0) scale(-1 1)" : undefined
                          }
                        >
                          <g
                            stroke="#ce8389"
                            strokeWidth="2"
                            strokeLinejoin="round"
                          >
                            <path
                              d="M101 129Q67 115 65 82Q91 87 106 113Q82 81 88 63Q113 82 115 116Z"
                              fill="#eaa0a2"
                            />
                            <path
                              d="M102 132Q76 112 55 119Q61 141 99 148Z"
                              fill="#f3b6ac"
                            />
                          </g>
                        </g>
                      ))}
                      <path
                        d="M84 140Q85 93 133 86Q162 77 188 86Q237 95 236 140Q239 190 161 196Q80 192 84 140Z"
                        fill={`url(#${bodyGradId})`}
                      />
                    </>
                  )}
                  {kind === "penguin" && (
                    <>
                      <path
                        d="M87 137Q87 85 146 76Q143 67 151 60Q157 72 163 73Q166 61 178 63L173 76Q231 82 233 138Q234 191 161 194Q87 192 87 137Z"
                        fill={`url(#${bodyGradId})`}
                      />
                      <path
                        d="M160 123Q139 98 116 114Q92 132 108 163Q119 188 160 188Q201 188 213 161Q226 129 204 114Q181 98 160 123Z"
                        fill="#fff6e7"
                      />
                    </>
                  )}

                  {/* Expressive Face */}
                  {renderFace(
                    kind === "owl" || kind === "penguin" ? 137 : 139,
                    kind === "owl" || kind === "penguin" ? 29 : 31,
                  )}

                  {/* Base Accessories & Wardrobe Headwear locked directly to Head pivot */}
                  <g transform={`translate(${look.x} ${look.y})`}>
                    {renderBaseAccessory()}
                    <Headwear look={look} />
                  </g>
                  <Finishing look={look} />
                </g>
              </motion.g>
            </g>

            {/* 6. Front Paper Prop (rendered BEHIND front paws so paws visibly grip paper edges!) */}
            {pose.paper.visible && !pose.paper.behindTorso && renderPaperProp()}

            {/* 7. Front Fixed-Length Articulated Arms (always natural, short, consistent length) */}
            {!pose.leftArm.behindTorso && (
              <ArticulatedArm
                side="left"
                arm={pose.leftArm}
                fill={armFill}
                stroke={armStroke}
                state={state}
                reduced={reduced}
              />
            )}
            {!pose.rightArm.behindTorso && (
              <ArticulatedArm
                side="right"
                arm={pose.rightArm}
                fill={armFill}
                stroke={armStroke}
                state={state}
                reduced={reduced}
              />
            )}
          </g>
        </motion.g>
      </g>

      {/* Subtle Emotion Glints (crisp vector marks, never cluttered) */}
      {(isScaredOrNervous || state === "embarrassed_hide") && (
        <motion.path
          d="M232 94 Q239 107 232 114 Q225 107 232 94 Z"
          fill="#7dd3fc"
          stroke="#0284c7"
          strokeWidth="1.6"
          initial={{ y: 0, opacity: 0.9 }}
          animate={
            reduced ? { y: 0, opacity: 0.9 } : { y: [0, 5, 0], opacity: [0.95, 0.65, 0.95] }
          }
          transition={{ duration: 0.85, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      {state === "confused" && (
        <g transform="translate(238 74)">
          <motion.g
            initial={{ y: 0, rotate: 0 }}
            animate={
              reduced ? { y: 0, rotate: 0 } : { y: [0, -3.5, 0], rotate: [-4, 4, -4] }
            }
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "0px 0px" }}
          >
            <path
              d="M-7 -8 q0-9 8-9 t8 7 q0 5-5 8 t-2.5 6"
              fill="none"
              stroke="#d97706"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <circle cx="1.5" cy="12" r="2.5" fill="#d97706" />
          </motion.g>
        </g>
      )}
      {state === "surprised" && (
        <g transform="translate(238 70)">
          <motion.g
            fill="#dc2626"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2, ease: SMOOTH_EASE }}
            style={{ transformOrigin: "0px 0px" }}
          >
            <rect x="-2.8" y="-18" width="5.6" height="21" rx="2.8" />
            <circle cx="0" cy="10" r="3.1" />
          </motion.g>
        </g>
      )}
      {state === "sleeping" && (
        <motion.g
          fill={accent.dark}
          fontFamily="sans-serif"
          fontWeight="700"
          initial={{ y: 0, opacity: 0.7 }}
          animate={
            reduced ? { y: 0, opacity: 0.75 } : { y: [0, -6, 0], opacity: [0.55, 0.95, 0.55] }
          }
          transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
        >
          <text x="228" y="88" fontSize="17">
            z
          </text>
          <text x="244" y="68" fontSize="22">
            Z
          </text>
        </motion.g>
      )}

      {/* Existing Wardrobe Glints */}
      <Glints effect={look.effect} />
    </svg>
  );
}
