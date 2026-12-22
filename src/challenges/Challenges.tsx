import { useEffect, useRef, useState } from "react";
import { ArrowRight, ShieldCheck, Shuffle } from "lucide-react";
import { prefersLessMotion } from "../foundation/useHashTarget";
import { Fold } from "../ui/Fold";
import { Poster } from "../ui/Poster";
import { CHALLENGES, type FocusChallenge } from "./challenges";
import Deck, { iconOf, type DeckState } from "./Deck";
import Review from "./Review";
import Writing from "./Writing";
import {
  DURATION_MS,
  elapsedMs,
  loadRun,
  loadScores,
  newRun,
  saveRun,
  saveScore,
  topicText,
  totalOf,
  type ChallengeRun,
  type ScoreMap,
} from "./run";
import "./challenges.css";

/** The page changes under the student without a new address, so it starts at its top again. */
function toTop() {
  window.requestAnimationFrame(() => {
    document.documentElement.scrollTop = 0;
    document.getElementById("ch-title")?.focus({ preventScroll: true });
  });
}

/** How long the pile, the cut and the pile again are shown before a card comes forward. */
const SHUFFLE: readonly [DeckState, number][] = [
  ["pile", 420],
  ["split", 230],
  ["pile", 230],
];

function Choose({ scores, start }: { scores: ScoreMap; start: (id: string) => void }) {
  const [drawn, setDrawn] = useState<FocusChallenge | null>(null);
  const [deck, setDeck] = useState<DeckState>("fan");
  const [busy, setBusy] = useState(false);
  const timers = useRef<number[]>([]);
  const list = useRef<HTMLElement>(null);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const show = (card: FocusChallenge) => {
    setDrawn(card);
    setDeck("pile");
    setBusy(false);
  };
  const draw = () => {
    const others = CHALLENGES.filter((c) => c !== drawn);
    // Cards the student has not done yet come first; when all are done, any of them.
    const fresh = others.filter((c) => !scores[c.id]);
    const from = fresh.length ? fresh : others;
    const card = from[Math.floor(Math.random() * from.length)];
    if (prefersLessMotion()) {
      show(card);
      return;
    }
    setBusy(true);
    setDrawn(null);
    let at = 0;
    timers.current = SHUFFLE.map(([state, ms]) => {
      const id = window.setTimeout(() => setDeck(state), at);
      at += ms;
      return id;
    });
    timers.current.push(window.setTimeout(() => show(card), at));
  };

  const done = Object.keys(scores).length;
  const rows = CHALLENGES.map((c) => {
    const Icon = iconOf(c.id);
    const record = scores[c.id];
    return (
      <Fold
        key={c.id}
        icon={
          <span className="ui-row-icon" aria-hidden="true">
            <Icon size={23} />
          </span>
        }
        title={c.title}
        note={topicText(c.topic)}
        aside={record && <span className="ui-chip">{`Cao nhất ${record.best}/10`}</span>}
      >
        <p className="ui-p">{c.scenario}</p>
        <button type="button" className="ui-btn" onClick={() => start(c.id)}>
          {record ? "Làm lại 20 phút" : "Bắt đầu 20 phút"}
          <ArrowRight size={19} className="ui-go" aria-hidden="true" />
        </button>
      </Fold>
    );
  });
  const half = Math.ceil(rows.length / 2);

  return (
    <div className="ui-page ch" data-tone="golden" data-no-reveal="">
      <header className="ui-top">
        <h1 id="ch-title" className="ui-h1" tabIndex={-1}>
          20 phút thử thách
        </h1>
      </header>
      <section className="ch-table" data-ground="gold" aria-labelledby="ch-draw">
        <div className="ch-say" aria-live="polite" aria-busy={busy}>
          {drawn ? (
            <div key={drawn.id} className="ch-said">
              <h2 id="ch-draw" className="ui-h2">
                {drawn.title}
              </h2>
              <p className="ui-lead">{drawn.scenario}</p>
            </div>
          ) : (
            <div key="intro" className="ch-said">
              <h2 id="ch-draw" className="ui-h2">
                Rút một thẻ, giải trong 20 phút
              </h2>
              <p className="ui-lead">Mỗi thẻ là một tình huống và 5 câu hỏi. Làm xong, em tự chấm theo thang 10 điểm.</p>
            </div>
          )}
          <div className="ui-actions">
            {drawn ? (
              <>
                <button type="button" className="ui-btn" data-size="lg" onClick={() => start(drawn.id)}>
                  Bắt đầu 20 phút
                  <ArrowRight size={20} className="ui-go" aria-hidden="true" />
                </button>
                <button type="button" className="ui-btn" data-kind="line" onClick={draw}>
                  <Shuffle size={18} aria-hidden="true" />
                  Rút thẻ khác
                </button>
              </>
            ) : (
              <>
                <button type="button" className="ui-btn" data-size="lg" disabled={busy} onClick={draw}>
                  <Shuffle size={20} aria-hidden="true" />
                  Rút một thẻ
                </button>
                <button
                  type="button"
                  className="ui-link"
                  onClick={() =>
                    list.current?.scrollIntoView?.({ block: "start", behavior: prefersLessMotion() ? "auto" : "smooth" })
                  }
                >
                  Tự chọn trong 11 thẻ
                </button>
              </>
            )}
          </div>
        </div>
        <Deck state={deck} drawn={drawn?.id ?? null} onPick={(id) => !busy && show(CHALLENGES.find((c) => c.id === id)!)} />
      </section>

      <section ref={list} className="ch-list" aria-labelledby="ch-list">
        <div className="ui-top">
          <h2 id="ch-list" className="ui-h2">
            Tự chọn một thẻ
          </h2>
          {done > 0 && <p className="ui-chip">{`Đã làm ${done}/${CHALLENGES.length} thẻ`}</p>}
        </div>
        <div className="ch-columns">
          <div className="ui-folds">{rows.slice(0, half)}</div>
          <div className="ui-folds">{rows.slice(half)}</div>
        </div>
      </section>

      <section className="ch-about" aria-labelledby="ch-about">
        <div>
          <h2 id="ch-about" className="ui-h3">
            Bộ thẻ này từ đâu?
          </h2>
          <p className="ui-p">
            {`${CHALLENGES.length} thử thách liên môn cho học sinh lớp 6–9, dựa trên bộ câu hỏi của chiến dịch Popcorn Brain Reset. Em làm được ngay, không cần AI hay tài khoản.`}
          </p>
          <p className="ch-private">
            <ShieldCheck size={20} aria-hidden="true" />
            <span>
              Câu trả lời lưu trong trình duyệt này, không gửi lên máy chủ. Hãy lưu ý khi dùng chung máy với người khác.
            </span>
          </p>
        </div>
        <Poster id="card-reset-guide" sizes="(max-width: 899px) 92vw, 520px" />
      </section>
    </div>
  );
}

export default function Challenges({ openChat }: { openChat?: () => void } = {}) {
  const [run, setRun] = useState<ChallengeRun | null>(loadRun);
  const [scores, setScores] = useState<ScoreMap>(loadScores);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => saveRun(run), [run]);
  const ticking = run?.phase === "writing" && !run.pausedAt;
  useEffect(() => {
    if (!ticking) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [ticking, run?.id]);

  const challenge = CHALLENGES.find((item) => item.id === run?.id);
  const update = (patch: Partial<ChallengeRun>) => setRun((old) => (old ? { ...old, ...patch } : old));
  const leave = () => {
    // Only a full set of marks is a score out of 10.
    if (run?.phase === "review" && run.marked?.every(Boolean)) setScores(saveScore(run.id, totalOf(run)));
    setRun(null);
    toTop();
  };

  if (!run || !challenge)
    return (
      <Choose
        scores={scores}
        start={(id) => {
          const ts = Date.now();
          setNow(ts);
          setRun(newRun(id, ts));
          toTop();
        }}
      />
    );
  if (run.phase === "review")
    return <Review challenge={challenge} run={run} update={update} leave={leave} openChat={openChat} />;
  return (
    <Writing
      challenge={challenge}
      run={run}
      elapsed={elapsedMs(run, now)}
      update={update}
      leave={leave}
      togglePause={() => {
        const ts = Date.now();
        setNow(ts);
        setRun((old) => {
          if (!old || old.phase !== "writing") return old;
          if (!old.pausedAt) return { ...old, pausedAt: ts };
          return { ...old, pausedMs: (old.pausedMs ?? 0) + Math.max(0, ts - old.pausedAt), pausedAt: null };
        });
      }}
      finish={() => {
        const ts = Date.now();
        setRun((old) =>
          old
            ? { ...old, phase: "review", step: 0, pausedAt: null, usedMs: Math.min(elapsedMs(old, ts), DURATION_MS) }
            : old,
        );
        toTop();
      }}
    />
  );
}
