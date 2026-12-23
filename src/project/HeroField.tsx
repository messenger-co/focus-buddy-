import { useEffect, useState } from "react";
import { motionAllowed } from "../foundation/motion";
import GatherCanvas from "../ui/gather/GatherCanvas";

/** Where the kernels drift: the dark side the photo leaves free. */
const ZONE = { x0: 0.01, x1: 0.56, y0: 0.13, y1: 0.98 };
/** The thread passes under the words and runs on into the light over the desk; on a phone it crosses between photo and words. */
const COURSE = { y: 0.83, swell: 0.045 };
const NARROW = { count: 13, zone: { x0: 0.02, x1: 0.98, y0: 0.34, y1: 0.99 }, course: { y: 0.5, swell: 0.035 } };
const APART_MS = 4600;
const TOGETHER_MS = 3400;

/**
 * Attention, as the project tells it: the kernels scatter, are gathered into one
 * thread, and scatter again, over and over. Reaching for the start button (`called`)
 * holds them together. Its state is kept here so that the page is not drawn again.
 */
export default function HeroField({ called }: { called: boolean }) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (called || !motionAllowed()) return;
    const timer = window.setTimeout(() => setHeld((now) => !now), held ? TOGETHER_MS : APART_MS);
    return () => window.clearTimeout(timer);
  }, [called, held]);
  return <GatherCanvas gathered={called || held} count={34} seed={41} zone={ZONE} course={COURSE} narrow={NARROW} alive className="pj-hero-field" />;
}
