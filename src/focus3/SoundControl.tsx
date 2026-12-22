import { Headphones, Volume2, VolumeX } from "lucide-react";
import { soundscapes, type FocusSettings, type Soundscape } from "./settings";
import type { useAmbience } from "./useAmbience";

/** Background sound: which one, on or off, how loud. */
export default function SoundControl({
  settings,
  write,
  audio,
}: {
  settings: FocusSettings;
  write: (patch: Partial<FocusSettings>) => void;
  audio: ReturnType<typeof useAmbience>;
}) {
  return (
    <div className="fc-sound">
      <label className="fc-sound-pick">
        <Headphones size={18} aria-hidden="true" />
        <span className="ui-sr">Âm thanh nền</span>
        <select
          value={settings.sound}
          onChange={(e) => {
            const sound = e.target.value as Soundscape;
            write({ sound });
            void audio.play(sound);
          }}
        >
          {Object.entries(soundscapes).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {settings.sound !== "off" && (
        <>
          <button
            type="button"
            className="fc-round"
            aria-label={audio.playing ? "Tắt âm thanh nền" : "Phát âm thanh nền"}
            onClick={() => (audio.playing ? audio.stop() : void audio.play(settings.sound))}
          >
            {audio.playing ? <Volume2 size={19} aria-hidden="true" /> : <VolumeX size={19} aria-hidden="true" />}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={settings.volume}
            aria-label="Âm lượng nền"
            aria-valuetext={settings.volume + "%"}
            onChange={(e) => write({ volume: Number(e.target.value) })}
          />
        </>
      )}
      {audio.error && <p role="status">{audio.error}</p>}
    </div>
  );
}
