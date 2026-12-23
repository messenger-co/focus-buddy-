import { useState } from "react";
import { Waves } from "lucide-react";
import { updateAppearance, useAppearance } from "./appearance";
import { systemAsksLess } from "./systemMotion";

const KEY = "focus-buddy-motion-offer-v1";

/**
 * On a computer with its animations switched off the site stands still, and nobody
 * would know why. This says so once and lets the student play them here all the same.
 */
export default function MotionOffer() {
  const { motion } = useAppearance();
  const [left, setLeft] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== null;
    } catch {
      return true;
    }
  });
  if (left || motion !== "normal" || !systemAsksLess()) return null;
  const leave = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // Private browsing: the answer holds until the page is closed.
    }
    setLeft(true);
  };
  return (
    <div className="site-status-banner motion" role="status">
      <Waves size={19} aria-hidden="true" />
      <span>
        <strong>Máy này đang tắt hiệu ứng chuyển động</strong> nên trang đứng yên. Em có muốn bật cho Focus Buddy không?
      </span>
      <button className="site-status-refresh" type="button" onClick={() => updateAppearance({ motion: "enhanced" })}>
        Bật hiệu ứng
      </button>
      <button className="site-status-close" type="button" onClick={leave}>
        Để yên
      </button>
    </div>
  );
}
