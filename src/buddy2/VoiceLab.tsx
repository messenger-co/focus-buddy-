import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_VOICE_TUNING,
  EXPRESSION_AUDIO_PROFILES,
  renderSpeech,
  type DialogueSpeed,
  type VoiceEngine,
  type VoiceTuning,
} from "./blipAudio";
import type { BuddyExpression } from "./stateMachine";
import "./voiceLab.css";

/**
 * Developer voice lab (hidden; not linked anywhere). Opens at #/voice-lab in a dev build,
 * or in production after `localStorage.setItem("focus-buddy-dev", "1")`.
 *
 * Renders Buddy's dialogue voice offline with the exact speech plan the dialogue uses, so
 * what you hear and the waveform you see are the same audio. A is the classic one-blip-per-
 * syllable voice, B the legato voice. A reference recording can be loaded for side-by-side
 * listening; nothing is uploaded anywhere.
 */
type Rendered = { label: string; buffer: AudioBuffer };

const DEFAULT_TEXT = "Chào bạn! Hôm nay mình học môn Toán nhé. Bạn sẵn sàng chưa?";
const EXPRESSIONS = (Object.keys(EXPRESSION_AUDIO_PROFILES) as BuddyExpression[]).filter(
  (e) => !EXPRESSION_AUDIO_PROFILES[e].silent,
);
const SLIDERS: Array<{ key: keyof VoiceTuning | "rate" | "volume"; label: string; min: number; max: number }> = [
  { key: "pitch", label: "Pitch", min: 0.6, max: 1.6 },
  { key: "rate", label: "Speech speed", min: 0.6, max: 1.8 },
  { key: "formant", label: "Formant (mouth size)", min: 0.75, max: 1.35 },
  { key: "articulation", label: "Articulation", min: 0.3, max: 1.8 },
  { key: "variation", label: "Pitch variation", min: 0, max: 2 },
  { key: "breath", label: "Breath", min: 0, max: 2.5 },
  { key: "volume", label: "Volume", min: 0, max: 1 },
];
const DEFAULTS = { ...DEFAULT_VOICE_TUNING, rate: 1, volume: 0.65 };

function stats(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0);
  let peak = 0;
  let voiced = 0;
  let sum = 0;
  const hop = Math.round(buffer.sampleRate * 0.005);
  const frames: number[] = [];
  for (let i = 0; i + hop <= data.length; i += hop) {
    let e = 0;
    for (let j = i; j < i + hop; j++) {
      e += data[j] * data[j];
      peak = Math.max(peak, Math.abs(data[j]));
    }
    frames.push(Math.sqrt(e / hop));
    sum += e;
  }
  const top = Math.max(...frames, 1e-9);
  const active = frames.filter((f) => f > top * 0.0178); // within 35 dB of the loudest frame
  for (const f of active) if (f > top * 0.0316) voiced++;
  return {
    seconds: buffer.duration,
    peakDb: 20 * Math.log10(peak || 1e-9),
    rmsDb: 10 * Math.log10(sum / data.length || 1e-12),
    voicedPct: active.length ? (100 * voiced) / active.length : 0,
  };
}

function drawWave(canvas: HTMLCanvasElement | null, buffers: Rendered[]) {
  if (!canvas) return;
  const g = canvas.getContext("2d");
  if (!g) return;
  const { width, height } = canvas;
  g.clearRect(0, 0, width, height);
  const rows = Math.max(1, buffers.length);
  const longest = Math.max(...buffers.map((b) => b.buffer.duration), 0.1);
  buffers.forEach(({ label, buffer }, row) => {
    const top = (row * height) / rows;
    const mid = top + height / rows / 2;
    const amp = height / rows / 2 - 6;
    const data = buffer.getChannelData(0);
    const columns = Math.round((width * buffer.duration) / longest);
    const step = Math.max(1, Math.floor(data.length / columns));
    g.fillStyle = row % 2 ? "#3f6f8f" : "#2f6b47";
    for (let x = 0; x < columns; x++) {
      let lo = 0;
      let hi = 0;
      for (let j = x * step; j < Math.min(data.length, (x + 1) * step); j++) {
        lo = Math.min(lo, data[j]);
        hi = Math.max(hi, data[j]);
      }
      g.fillRect(x, mid - hi * amp, 1, Math.max(1, (hi - lo) * amp));
    }
    g.fillStyle = "#555";
    g.font = "12px system-ui";
    g.fillText(label, 6, top + 14);
  });
}

export default function VoiceLab() {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [expression, setExpression] = useState<BuddyExpression>("normal");
  const [speed, setSpeed] = useState<Exclude<DialogueSpeed, "instant">>("normal");
  const [values, setValues] = useState(DEFAULTS);
  const [renders, setRenders] = useState<Rendered[]>([]);
  const [reference, setReference] = useState<Rendered | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const ctx = useRef<AudioContext | null>(null);
  const playing = useRef<AudioBufferSourceNode[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    drawWave(canvas.current, reference ? [...renders, reference] : renders);
  }, [renders, reference]);

  useEffect(
    () => () => {
      stop();
      void ctx.current?.close().catch(() => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  function audio(): AudioContext {
    if (!ctx.current || ctx.current.state === "closed") ctx.current = new AudioContext();
    if (ctx.current.state === "suspended") void ctx.current.resume();
    return ctx.current;
  }

  function stop() {
    for (const source of playing.current) {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
    }
    playing.current = [];
  }

  function play(list: Rendered[]) {
    stop();
    const ac = audio();
    let at = ac.currentTime + 0.05;
    for (const { buffer } of list) {
      const source = ac.createBufferSource();
      source.buffer = buffer;
      source.connect(ac.destination);
      source.start(at);
      playing.current.push(source);
      at += buffer.duration + 0.35;
    }
  }

  async function render(engines: VoiceEngine[]) {
    setBusy(true);
    try {
      const { rate, volume, ...tuning } = values;
      const out: Rendered[] = [];
      for (const engine of engines) {
        const buffer = await renderSpeech(text, expression, speed, { engine, tuning, rate, volume });
        if (buffer) out.push({ label: engine === "classic" ? "A · classic blips" : "B · legato voice", buffer });
      }
      setRenders(out);
      setNote(
        out
          .map((r) => {
            const s = stats(r.buffer);
            return `${r.label}: ${s.seconds.toFixed(2)} s, peak ${s.peakDb.toFixed(1)} dBFS, RMS ${s.rmsDb.toFixed(1)} dBFS, voiced ${s.voicedPct.toFixed(0)}%`;
          })
          .join(" · "),
      );
      play(out);
    } finally {
      setBusy(false);
    }
  }

  async function loadReference(file: File | undefined) {
    if (!file) return;
    try {
      const buffer = await audio().decodeAudioData(await file.arrayBuffer());
      setReference({ label: `Reference · ${file.name}`, buffer });
    } catch {
      setNote("That file could not be decoded (try WAV, MP3 or OGG).");
    }
  }

  return (
    <section className="voice-lab" aria-labelledby="voice-lab-title">
      <h1 id="voice-lab-title">Voice lab</h1>
      <p className="voice-lab-hint">
        Developer tool. A = classic blips, B = legato voice. Renders use the dialogue&apos;s own speech plan.
      </p>
      <label className="voice-lab-field">
        <span>Dialogue</span>
        <textarea value={text} rows={3} maxLength={400} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="voice-lab-row">
        <label className="voice-lab-field">
          <span>Expression</span>
          <select value={expression} onChange={(e) => setExpression(e.target.value as BuddyExpression)}>
            {EXPRESSIONS.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </label>
        <label className="voice-lab-field">
          <span>Dialogue speed</span>
          <select value={speed} onChange={(e) => setSpeed(e.target.value as typeof speed)}>
            <option>slow</option>
            <option>normal</option>
            <option>fast</option>
          </select>
        </label>
      </div>
      <div className="voice-lab-sliders">
        {SLIDERS.map(({ key, label, min, max }) => (
          <label key={key} className="voice-lab-field">
            <span>
              {label} <output>{values[key].toFixed(2)}</output>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              step={0.01}
              value={values[key]}
              onChange={(e) => {
                const value = Number(e.target.value);
                setValues((v) => ({ ...v, [key]: value }));
              }}
            />
          </label>
        ))}
      </div>
      <div className="voice-lab-row">
        <button type="button" className="button primary" disabled={busy} onClick={() => void render(["legato"])}>
          Play B (legato)
        </button>
        <button type="button" className="button secondary" disabled={busy} onClick={() => void render(["classic"])}>
          Play A (classic)
        </button>
        <button type="button" className="button secondary" disabled={busy} onClick={() => void render(["classic", "legato"])}>
          A then B
        </button>
        <button type="button" className="button secondary" disabled={!reference} onClick={() => reference && play([reference])}>
          Play reference
        </button>
        <button type="button" className="button secondary" onClick={stop}>
          Stop
        </button>
        <button type="button" className="button secondary" onClick={() => setValues(DEFAULTS)}>
          Reset defaults
        </button>
      </div>
      <label className="voice-lab-field">
        <span>Reference audio (stays on this device)</span>
        <input type="file" accept="audio/*" onChange={(e) => void loadReference(e.target.files?.[0])} />
      </label>
      <canvas ref={canvas} className="voice-lab-wave" width={960} height={240} aria-label="Waveforms" />
      {note && (
        <p className="voice-lab-note" role="status">
          {note}
        </p>
      )}
    </section>
  );
}
