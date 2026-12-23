import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";
import type { MotionChoice } from "./appearance";
import { wantsLess } from "./systemMotion";

/** What moves the parts drawn with the motion library: it comes after the first page is on screen. */
const features = () => import("./motionFeatures").then((code) => code.default);

/** The motion library for everything inside: still only when the student asked for less movement. */
export default function MotionScope({ choice, children }: { choice: MotionChoice; children: ReactNode }) {
  return (
    <LazyMotion features={features}>
      <MotionConfig reducedMotion={wantsLess(choice) ? "always" : "never"}>{children}</MotionConfig>
    </LazyMotion>
  );
}
