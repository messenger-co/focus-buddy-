import { useEffect, useState } from "react";
import { Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { VOICE_SPEED, findVoice } from "../../../supabase/functions/buddy-voice/voices.ts";
import { cachedVoiceCatalog, loadVoiceCatalog, type VoiceCatalogStatus } from "./voiceCatalog";
import { standInVoice } from "./voicePlayer";
import { resetVoiceChoice, useVoicePrefs, voiceCharacter, voiceForCharacter, writeVoicePrefs } from "./voicePrefs";

/** What Buddy's AI voice is doing, shown in the panel and on Buddy's root element. */
export type VoiceUiState = "off" | "idle" | "preparing" | "speaking" | "unavailable";

interface Props {
  character: string;
  voiceState: VoiceUiState;
  /** Vietnamese notice from the last failure, if any. */
  notice: string | null;
  muted: boolean;
  canReplay: boolean;
  onPreview: (voiceId: string) => void;
  onStop: () => void;
  onReplay: () => void;
}

const REGION = { north: ["miền Bắc", "northern"], south: ["miền Nam", "southern"] } as const;
const GENDER = { female: ["nữ", "female"], male: ["nam", "male"] } as const;

/**
 * "Giọng nói của Buddy" settings inside Buddy's preferences panel. Every
 * change applies at once (no reload) and is kept on this device.
 */
export function VoiceSettings({ character, voiceState, notice, muted, canReplay, onPreview, onStop, onReplay }: Props) {
  const prefs = useVoicePrefs();
  const [catalog, setCatalog] = useState<VoiceCatalogStatus>(() => cachedVoiceCatalog());

  useEffect(() => {
    if (!prefs.enabled) return;
    let live = true;
    void loadVoiceCatalog().then((status) => {
      if (live) setCatalog(status);
    });
    return () => {
      live = false;
    };
  }, [prefs.enabled]);

  const voiceId = voiceForCharacter(character, prefs);
  const voice = findVoice(voiceId);
  const standIn = findVoice(standInVoice(voiceId));
  const describe = (id: string) => {
    const v = findVoice(id);
    if (!v) return id;
    const i = 0;
    return `${v.name} · ${v.region ? `${GENDER[v.gender][i]} ${REGION[v.region][i]}` : GENDER[v.gender][i]}`;
  };

  const status =
    voiceState === "preparing"
      ? "Đang chuẩn bị giọng nói"
      : voiceState === "speaking"
        ? "Đang phát giọng nói"
        : voiceState === "unavailable" || catalog.state === "offline"
          ? "Giọng nói AI tạm thời không khả dụng"
          : catalog.state === "ready"
            ? "Đã kết nối giọng nói AI"
            : "Đang kiểm tra kết nối…";

  return (
    <section className="b2-voice-settings" aria-label="Giọng nói của Buddy">
      <label className="b2-voice-toggle">
        <input
          type="checkbox"
          checked={prefs.enabled}
          onChange={(e) => writeVoicePrefs({ enabled: e.target.checked })}
        />
        <span>
          <strong>Giọng nói của Buddy</strong>
          <small>Buddy đọc câu trả lời thành tiếng bằng giọng nói AI. Tắt thì chỉ còn chữ và âm thanh nhẹ.</small>
        </span>
      </label>

      {prefs.enabled && (
        <div className="b2-voice-body">
          <p className={`b2-voice-status is-${voiceState === "off" ? catalog.state : voiceState}`} role="status">
            {status}
          </p>
          {notice && voiceState === "unavailable" && <p className="b2-voice-notice">{notice}</p>}
          {muted && (
            <p className="b2-voice-notice">
              Buddy đang tắt tiếng. Bật âm thanh để nghe giọng nói.
            </p>
          )}

          <div className="b2-setting-row">
            <span>Giọng nói nhân vật</span>
            <strong className="b2-voice-name">{voice ? describe((standIn ?? voice).id) : "—"}</strong>
          </div>
          {voice && standIn && (
            <p className="b2-voice-notice">
              Giọng {voice.name} chưa dùng được, Buddy tạm đọc bằng giọng {standIn.name}.
            </p>
          )}

          <label className="b2-privacy-toggle">
            <input
              type="checkbox"
              checked={prefs.autoVoice}
              onChange={(e) => writeVoicePrefs({ autoVoice: e.target.checked })}
            />
            <span>Tự động chọn giọng</span>
          </label>

          {!prefs.autoVoice && (
            <div className="b2-setting-row">
              <label htmlFor="b2-voice-pick">Chọn giọng</label>
              <select
                id="b2-voice-pick"
                value={voiceId}
                onChange={(e) =>
                  writeVoicePrefs({
                    manualVoices: { ...prefs.manualVoices, [voiceCharacter(character)]: e.target.value },
                  })
                }
              >
                {(["female", "male"] as const).map((gender) => (
                  <optgroup key={gender} label={gender === "female" ? "Giọng nữ" : "Giọng nam"}>
                    {catalog.voices
                      .filter((v) => v.gender === gender)
                      .map((v) => (
                        <option key={v.id} value={v.id} disabled={!v.available}>
                          {describe(v.id)}
                          {v.available ? "" : " (không khả dụng)"}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>
          )}

          <div className="b2-voice-buttons">
            <button type="button" className="b2-link-btn" onClick={() => onPreview(voiceId)} disabled={muted}>
              <Play size={13} aria-hidden="true" />
              Nghe thử
            </button>
            <button type="button" className="b2-link-btn" onClick={onStop} disabled={voiceState !== "preparing" && voiceState !== "speaking"}>
              <Square size={13} aria-hidden="true" />
              Dừng phát
            </button>
            <button type="button" className="b2-link-btn" onClick={onReplay} disabled={!canReplay || muted}>
              <Volume2 size={13} aria-hidden="true" />
              Phát lại
            </button>
            <button type="button" className="b2-link-btn" onClick={() => resetVoiceChoice(character)}>
              <RotateCcw size={13} aria-hidden="true" />
              Khôi phục mặc định
            </button>
          </div>

          <div className="b2-setting-row">
            <label htmlFor="b2-voice-volume">Âm lượng</label>
            <input
              id="b2-voice-volume"
              type="range"
              min={0}
              max={100}
              value={Math.round(prefs.volume * 100)}
              onChange={(e) => writeVoicePrefs({ volume: Number(e.target.value) / 100 })}
            />
          </div>
          <div className="b2-setting-row">
            <label htmlFor="b2-voice-speed">Tốc độ nói</label>
            <input
              id="b2-voice-speed"
              type="range"
              min={VOICE_SPEED.min}
              max={VOICE_SPEED.max}
              step={0.05}
              value={prefs.speed}
              onChange={(e) => writeVoicePrefs({ speed: Number(e.target.value) })}
              aria-valuetext={`${prefs.speed.toFixed(2)}×`}
            />
            <output htmlFor="b2-voice-speed" className="b2-voice-speed">{prefs.speed.toFixed(2)}×</output>
          </div>

          <label className="b2-privacy-toggle">
            <input
              type="checkbox"
              checked={prefs.autoSpeak}
              onChange={(e) => writeVoicePrefs({ autoSpeak: e.target.checked })}
            />
            <span>Tự động đọc phản hồi</span>
          </label>
        </div>
      )}
    </section>
  );
}
