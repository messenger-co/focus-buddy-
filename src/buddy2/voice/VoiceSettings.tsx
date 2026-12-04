import { useEffect, useState } from "react";
import { Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { findVoice, isCharacterId } from "../../../supabase/functions/buddy-voice/voices.ts";
import { cachedVoiceCatalog, loadVoiceCatalog, type VoiceCatalogStatus } from "./voiceCatalog";
import { resetVoiceChoice, useVoicePrefs, voiceForCharacter, writeVoicePrefs } from "./voicePrefs";

/** What Buddy's AI voice is doing, shown in the panel and on Buddy's root element. */
export type VoiceUiState = "off" | "idle" | "preparing" | "speaking" | "unavailable";

interface Props {
  english: boolean;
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
 * "Giọng nói AI — BETA" settings inside Buddy's preferences panel. Every
 * change applies at once (no reload) and is kept on this device.
 */
export function VoiceSettings({ english, character, voiceState, notice, muted, canReplay, onPreview, onStop, onReplay }: Props) {
  const prefs = useVoicePrefs();
  const [catalog, setCatalog] = useState<VoiceCatalogStatus>(() => cachedVoiceCatalog());
  const t = (vi: string, en: string) => (english ? en : vi);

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
  const describe = (id: string) => {
    const v = findVoice(id);
    if (!v) return id;
    const i = english ? 1 : 0;
    return `${v.name} · ${english ? `${GENDER[v.gender][i]}, ${REGION[v.region][i]}` : `${GENDER[v.gender][i]} ${REGION[v.region][i]}`}`;
  };

  const status =
    voiceState === "preparing"
      ? t("Đang chuẩn bị giọng nói", "Preparing the voice")
      : voiceState === "speaking"
        ? t("Đang phát giọng nói", "Speaking")
        : voiceState === "unavailable" || catalog.state === "offline"
          ? t("Giọng nói AI tạm thời không khả dụng", "The AI voice is unavailable right now")
          : catalog.state === "ready"
            ? t("Đã kết nối giọng nói AI", "AI voice connected")
            : t("Đang kiểm tra kết nối…", "Checking the connection…");

  return (
    <section className="b2-voice-settings" aria-label={t("Giọng nói AI — BETA", "AI voice — BETA")}>
      <label className="b2-voice-toggle">
        <input
          type="checkbox"
          checked={prefs.enabled}
          onChange={(e) => writeVoicePrefs({ enabled: e.target.checked })}
        />
        <span>
          <strong>
            {t("Giọng nói AI —", "AI voice —")} <span className="b2-beta-badge">BETA</span>
          </strong>
          <small>
            {t(
              "Trải nghiệm giọng nói tiếng Việt tự nhiên, biểu cảm và phù hợp với từng nhân vật Buddy.",
              "Natural, expressive Vietnamese speech that suits each Buddy character.",
            )}
          </small>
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
              {t("Buddy đang tắt tiếng. Bật âm thanh để nghe giọng nói.", "Buddy is muted. Unmute to hear the voice.")}
            </p>
          )}

          <div className="b2-setting-row">
            <span>{t("Giọng nói nhân vật", "Character voice")}</span>
            <strong className="b2-voice-name">{voice ? describe(voice.id) : "—"}</strong>
          </div>

          <label className="b2-privacy-toggle">
            <input
              type="checkbox"
              checked={prefs.autoVoice}
              onChange={(e) => writeVoicePrefs({ autoVoice: e.target.checked })}
            />
            <span>{t("Tự động chọn giọng", "Choose the voice automatically")}</span>
          </label>

          {!prefs.autoVoice && isCharacterId(character) && (
            <div className="b2-setting-row">
              <label htmlFor="b2-voice-pick">{t("Chọn giọng", "Voice")}</label>
              <select
                id="b2-voice-pick"
                value={voiceId}
                onChange={(e) =>
                  writeVoicePrefs({ manualVoices: { ...prefs.manualVoices, [character]: e.target.value } })
                }
              >
                {(["female", "male"] as const).map((gender) => (
                  <optgroup key={gender} label={english ? (gender === "female" ? "Female" : "Male") : gender === "female" ? "Giọng nữ" : "Giọng nam"}>
                    {catalog.voices
                      .filter((v) => v.gender === gender)
                      .map((v) => (
                        <option key={v.id} value={v.id} disabled={!v.available}>
                          {describe(v.id)}
                          {v.available ? "" : t(" (không khả dụng)", " (unavailable)")}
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
              {t("Nghe thử", "Preview")}
            </button>
            <button type="button" className="b2-link-btn" onClick={onStop} disabled={voiceState !== "preparing" && voiceState !== "speaking"}>
              <Square size={13} aria-hidden="true" />
              {t("Dừng phát", "Stop")}
            </button>
            <button type="button" className="b2-link-btn" onClick={onReplay} disabled={!canReplay || muted}>
              <Volume2 size={13} aria-hidden="true" />
              {t("Phát lại", "Replay")}
            </button>
            <button type="button" className="b2-link-btn" onClick={() => resetVoiceChoice(character)}>
              <RotateCcw size={13} aria-hidden="true" />
              {t("Khôi phục mặc định", "Reset to default")}
            </button>
          </div>

          <div className="b2-setting-row">
            <label htmlFor="b2-voice-volume">{t("Âm lượng", "Volume")}</label>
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
            <label htmlFor="b2-voice-speed">{t("Tốc độ nói", "Speaking speed")}</label>
            <input
              id="b2-voice-speed"
              type="range"
              min={0.8}
              max={1.25}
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
            <span>{t("Tự động đọc phản hồi", "Read replies aloud automatically")}</span>
          </label>
        </div>
      )}
    </section>
  );
}
