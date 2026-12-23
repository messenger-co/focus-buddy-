import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";
import type { MotionChoice } from "./appearance";

/** What moves the parts drawn with the motion library: it comes after the first page is on screen. */
const features = () => import("./motionFeatures").then((code) => code.default);

/** The motion library for everything inside: still when the student asked for less movement, else as the computer is set. */
export default function MotionScope({ choice, children }: { choice: MotionChoice; children: ReactNode }) {
  const still = choice === "off" || choice === "minimal";
  return (
    <LazyMotion features={features}>
      <MotionConfig reducedMotion={still ? "always" : choice === "enhanced" ? "never" : "user"}>{children}</MotionConfig>
    </LazyMotion>
  );
}
