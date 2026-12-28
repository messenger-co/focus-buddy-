import { useState } from "react";
import { Check, Pause, Play } from "lucide-react";
import type { Buddy, FocusSession } from "../../state";
import NightScene from "../../ui/scene/NightScene";
import { OpenWords } from "../OpenLine";
import type { OpenLine } from "../openLine";
import { readFocusSettings } from "../../focus3/settings";
import { noteTapped, useTaps } from "../../focus3/useTaps";
import SkipAhead from "../../sample/SkipAhead";
import { Stuck } from "../../work/HowTo";
import { MAY_SLEEP, useAwake } from "../../foundation/awake";
import { SELF_TIMED_CAP_MINUTES } from "../supports";
import { textOf, type FocusTask } from "../taskBank";
import SessionRing from "./SessionRing";

/**
 * Step 3, over the whole screen. No countdown: the ring only says that a session
 * is running, never how long is left, so there is nothing to look at but the paper.
 */
export default function WorkView({
  buddy,
  session,
  task,
  withFamily,
  resumed,
}: {
  buddy: Buddy;
  session: FocusSession;
  task: FocusTask | undefined;
  withFamily: boolean;
  /** The sentence left open last time, when this session goes on with the same task. */
  resumed: OpenLine | null;
}) {
  const [confirm, setConfirm] = useState(false);
  const stop = () => {
    setConfirm(false);
    void buddy.cancelFocus().catch(() => undefined);
  };
  const tap = useTaps(() => {
    noteTapped(session.id);
    stop();
  });
  const awake = useAwake();
  const [rings] = useState(() => readFocusSettings().chime);
  const paused = Boolean(session.paused_at);
  // Without the clock support the student times the 20 minutes and says when they are done.
  const selfTimed = session.mode === "stopwatch";
  return (
    <div className="gf-zen" role="region" aria-label="Phiên 20 phút tập trung vàng" data-ground="night">
      <NightScene />
      <div className="gf-zen-inner">
        <SessionRing gathered={!paused} rest={!paused} state={paused ? "paused" : "running"} onTap={tap}>
          <span role="status">
            <strong>Giờ vàng</strong>
            <small>{paused ? "đang tạm dừng" : selfTimed ? "em tự canh giờ" : "đang chạy, không đếm ngược"}</small>
          </span>
        </SessionRing>
        <div className="gf-zen-text">
          <h1 id="gf-zen-title" className="ui-h2" tabIndex={-1}>
            {task ? textOf(task.title) : session.goal || "Nhiệm vụ 20 phút"}
          </h1>
          <p className="ui-p">
            {selfTimed
              ? `Em xem đồng hồ thật, không dùng điện thoại. Đủ 20 phút thì dừng bút, kể cả đang giữa câu, rồi mở lại trang này và bấm “Em đã xong”. Nếu quên, app tự dừng ở phút ${SELF_TIMED_CAP_MINUTES}.`
              : `Úp máy xuống và làm trên giấy, không cần canh giờ. ${rings && awake !== "refused" ? "Bật tiếng và đừng tắt màn hình, hết 20 phút máy kêu chuông." : "App tự dừng ở phút 20."} Khi đó em dừng bút, kể cả đang giữa câu, rồi mở lại trang này để tự đánh giá.`}
          </p>
          {!selfTimed && !paused && rings && awake === "refused" && <p className="ui-p">{MAY_SLEEP}</p>}
          {resumed && (
            <div className="gf-zen-again">
              <p className="ui-p">Viết tiếp từ câu này</p>
              <OpenWords words={resumed.words} write />
            </div>
          )}
          {withFamily && (
            <p className="ui-p gf-zen-family">
              Phiên gia đình: bố mẹ cũng đang cất máy. Xong phiên, nhắc bố mẹ mở trang Giờ vàng cùng con và bấm xong.
            </p>
          )}
        </div>
        {confirm ? (
          <div className="gs-confirm" role="group" aria-label="Xác nhận kết thúc sớm">
            <p>Kết thúc sớm? Em vẫn tự đánh giá được, và phiên được ghi là dừng sớm.</p>
            <div className="ui-actions">
              <button type="button" className="ui-btn" data-kind="gold" onClick={() => setConfirm(false)}>
                Làm tiếp
              </button>
              <button
                type="button"
                className="ui-btn"
                data-kind="line"
                onClick={stop}
              >
                Kết thúc và tự đánh giá
              </button>
            </div>
          </div>
        ) : (
          <div className="ui-actions">
            {selfTimed && (
              <button
                type="button"
                className="ui-btn"
                data-kind="gold"
                data-size="lg"
                onClick={() => void buddy.completeFocus().catch(() => undefined)}
              >
                <Check size={20} aria-hidden="true" />
                Em đã xong
              </button>
            )}
            <button
              type="button"
              className="ui-btn"
              data-kind={paused ? "gold" : "soft"}
              onClick={() => void buddy.changeFocus(session.id, paused ? "resume" : "pause").catch(() => undefined)}
            >
              {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
              {paused ? "Tiếp tục" : "Tạm dừng"}
            </button>
            <button type="button" className="ui-btn" data-kind="line" onClick={() => setConfirm(true)}>
              Kết thúc sớm
            </button>
            <SkipAhead buddy={buddy} session={session} now={Date.now()} />
          </div>
        )}
        {task && !confirm && (
          <details className="ui-why gf-zen-steps">
            <summary>Xem lại các bước</summary>
            <ol>
              {task.steps.map((s, i) => (
                <li key={i}>{textOf(s)}</li>
              ))}
            </ol>
          </details>
        )}
        {!confirm && <Stuck task={task} className="ui-why gf-zen-steps" />}
      </div>
    </div>
  );
}
