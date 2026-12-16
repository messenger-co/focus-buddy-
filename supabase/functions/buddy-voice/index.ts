import {
  PreviewCache,
  VoiceCatalogue,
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
  // Azure AI Speech key and region: Edge Function secrets only
  // (supabase secrets set AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=...).
  // Never a VITE_ variable, never sent to the browser.
  AZURE_SPEECH_KEY: read("AZURE_SPEECH_KEY").trim(),
  AZURE_SPEECH_REGION: read("AZURE_SPEECH_REGION").trim().toLowerCase(),
  LIMITS: limitsFromEnv(read),
  USAGE: new VoiceUsage(),
  CATALOGUE: new VoiceCatalogue(),
  PREVIEWS: new PreviewCache(),
};

// The session (guest sessions included) is checked against Supabase Auth inside
// the handler on every speech request; no database access, no service_role key.
Deno.serve((request) => handleVoiceRequest(request, env));
