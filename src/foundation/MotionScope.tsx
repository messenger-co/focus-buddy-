import type { ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";

/** What moves the parts drawn with the motion library: it comes after the first page is on screen. */
const features = () => import("./motionFeatures").then((code) => code.default);

/** The motion library for everything inside, kept still when the student asked for less movement. */
export default function MotionScope({ still, children }: { still: boolean; children: ReactNode }) {
  return (
    <LazyMotion features={features}>
      <MotionConfig reducedMotion={still ? "always" : "user"}>{children}</MotionConfig>
    </LazyMotion>
  );
}
