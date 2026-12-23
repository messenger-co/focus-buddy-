import {
  PreviewCache,
  VoiceCatalogue,
  VoiceRefusals,
  VoiceUsage,
  handleVoiceRequest,
  limitsFromEnv,
  type VoiceEnv,
} from "./handler.ts";

const read = (name: string) => Deno.env.get(name) || "";

const env: VoiceEnv = {
  SUPABASE_URL: read("SUPABASE_URL"),
  SUPABASE_PUBLISHABLE_KEY: read("SUPABASE_ANON_KEY"),
  ALLOWED_ORIGIN: read("ALLOWED_ORIGIN"),
  // ElevenLabs key: an Edge Function secret only
  // (supabase secrets set ELEVENLABS_API_KEY=...).
  // Never a VITE_ variable, never sent to the browser.
  ELEVENLABS_API_KEY: read("ELEVENLABS_API_KEY").trim(),
  LIMITS: limitsFromEnv(read),
  USAGE: new VoiceUsage(),
  CATALOGUE: new VoiceCatalogue(),
  REFUSED: new VoiceRefusals(),
  PREVIEWS: new PreviewCache(),
};

// The session (guest sessions included) is checked against Supabase Auth inside
// the handler on every speech request; no database access, no service_role key.
Deno.serve((request) => handleVoiceRequest(request, env));
