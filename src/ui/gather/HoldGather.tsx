import { useCallback, useEffect, useRef, useState } from "react";
import { Hand, RotateCcw } from "lucide-react";
import { campaignImgProps } from "../../foundation/campaignMedia";
import { prefersLessMotion } from "../../foundation/useHashTarget";
import GatherCanvas from "./GatherCanvas";
import { useSay } from "../../foundation/reader";
import "./gather.css";

type State = "idle" | "holding" | "slipped" | "held";

const SAY: Record<State, string> = {
  idle: "Mỗi hạt bỏng ngô là một lần thông báo kéo em đi.",
  holding: "Giữ nguyên, đừng buông…",
  slipped: "Buông ra là sự chú ý tản đi ngay. Giữ lâu hơn một chút.",
  held: "Đó là tập trung: mọi thứ gom về một việc.",
};

/**
 * "Não bỏng ngô" without a definition: a boy's attention pops about his phone;
 * press and hold, and the kernels gather into one thread while the scene turns
 * into a desk with the phone put away. Let go too soon and they scatter. An
 * illustration only: nothing is measured or stored. Works with a finger, a
 * mouse, and Space or Enter; with reduced motion each press switches the scene.
 */
export default function HoldGather() {
  const say = useSay();
  const [state, setState] = useState<State>("idle");
  const scene = useRef<HTMLDivElement>(null);
  const holding = useRef(false);
  const gathered = state === "holding" || state === "held";

  const progress = useCallback((g: number) => {
    scene.current?.style.setProperty("--g", g.toFixed(3));
    if (g > 0.93 && holding.current) {
      holding.current = false;
      setState("held");
    }
  }, []);

  const press = () => {
    if (state === "held") return;
    holding.current = true;
    setState("holding");
    if (prefersLessMotion()) {
      holding.current = false;
      setState("held");
    }
  };
  const release = useCallback(() => {
    if (!holding.current) return;
    holding.current = false;
    setState("slipped");
  }, []);

  // A finger or mouse that leaves the button still counts as letting go.
  useEffect(() => {
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
    };
  }, [release]);

  return (
    <div className="hg" data-state={state} data-ground="night">
      <div className="hg-scene" ref={scene}>
        <img
          className="hg-photo"
          {...campaignImgProps("card-what-to-know.webp", "(max-width: 900px) 150vw, 1100px")}
          alt="Minh họa: một học sinh cầm điện thoại, các hạt bỏng ngô bay quanh đầu"
          loading="lazy"
          decoding="async"
        />
        <img
          className="hg-photo hg-photo-calm"
          {...campaignImgProps("card-reset-guide.webp", "(max-width: 900px) 150vw, 1100px")}
          alt="Minh họa: một học sinh úp điện thoại vào khay và viết bài trên giấy"
          loading="lazy"
          decoding="async"
        />
        <i className="hg-face" data-gather-clear="" aria-hidden="true" />
        <GatherCanvas gathered={gathered} count={26} seed={23} alive onProgress={progress} />
      </div>
      <div className="hg-bar" data-buddy-avoid="">
        <p className="hg-say" role="status">
          {say(SAY[state])}
        </p>
        {state === "held" ? (
          <button type="button" className="ui-btn" data-kind="line" onClick={() => setState("idle")}>
            <RotateCcw size={18} aria-hidden="true" />
            Thả ra, thử lại
          </button>
        ) : (
          <button
            type="button"
            className="ui-btn hg-hold"
            data-kind="gold"
            data-size="lg"
            onPointerDown={(event) => {
              if (event.button) return;
              press();
            }}
            onKeyDown={(event) => {
              if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                event.preventDefault();
                press();
              }
            }}
            onKeyUp={(event) => {
              if (event.key === " " || event.key === "Enter") release();
            }}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span className="hg-fill" aria-hidden="true" />
            <Hand size={20} aria-hidden="true" />
            Nhấn giữ để gom lại
          </button>
        )}
      </div>
    </div>
  );
}
