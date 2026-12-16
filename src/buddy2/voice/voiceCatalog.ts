import { apiBaseUrl, apiConfigured } from "../../cloud";
import { BUDDY_VOICES, type BuddyVoice } from "../../../supabase/functions/buddy-voice/voices.ts";

/**
 * The curated voice list with availability from the buddy-voice function
 * (which checks the ElevenLabs account's voice list). Kept for 6 hours in memory and
 * in localStorage, so opening the settings does not call the function again.
 */
export interface VoiceCatalogStatus {
  /** "ready": the function has its key; "offline": not configured or unreachable. */
  state: "ready" | "offline" | "unknown";
  voices: Array<BuddyVoice & { available: boolean }>;
  checkedAt: number;
}

const KEY = "focus-buddy-ai-voice-catalog-v1";
const TTL_MS = 6 * 3600_000;
const RETRY_MS = 60_000;

let memory: VoiceCatalogStatus | null = null;
let inFlight: Promise<VoiceCatalogStatus> | null = null;

const fallback = (state: VoiceCatalogStatus["state"]): VoiceCatalogStatus => ({
  state,
  voices: BUDDY_VOICES.map((voice) => ({ ...voice, available: true })),
  checkedAt: Date.now(),
});

function fromStorage(): VoiceCatalogStatus | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as VoiceCatalogStatus | null;
    if (raw && raw.state === "ready" && Array.isArray(raw.voices) && Date.now() - raw.checkedAt < TTL_MS) {
      return parse(raw, raw.checkedAt);
    }
  } catch {
    // Ignore: fetch again.
  }
  return null;
}

/** Keeps only curated voices; anything else in a response is ignored. */
function parse(body: unknown, checkedAt: number): VoiceCatalogStatus {
  const data = (body && typeof body === "object" ? body : {}) as { ready?: unknown; voices?: unknown };
  const listed = new Map<string, boolean>();
  if (Array.isArray(data.voices)) {
    for (const voice of data.voices) {
      if (voice && typeof voice === "object" && typeof (voice as { id?: unknown }).id === "string") {
        listed.set((voice as { id: string }).id, (voice as { available?: unknown }).available !== false);
      }
    }
  }
  return {
    state: data.ready === true ? "ready" : "offline",
    voices: BUDDY_VOICES.map((voice) => ({ ...voice, available: listed.get(voice.id) ?? true })),
    checkedAt,
  };
}

/** Last known status without a request ("unknown" until checked). */
export function cachedVoiceCatalog(): VoiceCatalogStatus {
  return memory ?? fromStorage() ?? fallback("unknown");
}

export function loadVoiceCatalog(fetcher: typeof fetch = fetch): Promise<VoiceCatalogStatus> {
  const stored = memory ?? fromStorage();
  if (stored) {
    const age = Date.now() - stored.checkedAt;
    if (stored.state === "ready" ? age < TTL_MS : age < RETRY_MS) return Promise.resolve((memory = stored));
  }
  if (!apiConfigured) return Promise.resolve((memory = fallback("offline")));
  inFlight ??= (async () => {
    try {
      const response = await fetcher(`${apiBaseUrl}/buddy-voice/voices`, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) return (memory = fallback("offline"));
      const status = parse(await response.json(), Date.now());
      memory = status;
      if (status.state === "ready") {
        try {
          localStorage.setItem(KEY, JSON.stringify(status));
        } catch {
          // Storage blocked: memory only.
        }
      }
      return status;
    } catch {
      return (memory = fallback("offline"));
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}
