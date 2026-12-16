import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AZURE_OUTPUT_FORMAT,
  DEFAULT_VOICE_LIMITS,
  PreviewCache,
  VoiceCatalogue,
  VoiceUsage,
  cleanSpeechText,
  handleVoiceRequest,
  limitsFromEnv,
  speechSsml,
  validateSpeakBody,
  vietnamDay,
  type VoiceEnv,
} from "../buddy-voice/handler.ts";
import { BUDDY_VOICES, CHARACTER_VOICES, PREVIEW_TEXT } from "../buddy-voice/voices.ts";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const ORIGIN = "https://example.github.io";
// A made-up key in Azure's format (letters and digits only); never a real one.
const KEY = "AzureTestKeyMustNotLeak000000000000";
const REGION = "southeastasia";
const SPEECH_HOST = `https://${REGION}.tts.speech.microsoft.com`;
const FEMALE = "vi-VN-HoaiMyNeural";
const MALE = "vi-VN-NamMinhNeural";

function makeEnv(overrides: Partial<VoiceEnv> = {}): VoiceEnv {
  return {
    SUPABASE_URL: "https://test-project.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_only",
    ALLOWED_ORIGIN: ORIGIN,
    AZURE_SPEECH_KEY: KEY,
    AZURE_SPEECH_REGION: REGION,
    LIMITS: { ...DEFAULT_VOICE_LIMITS },
    USAGE: new VoiceUsage(),
    CATALOGUE: new VoiceCatalogue(),
    PREVIEWS: new PreviewCache(),
    ...overrides,
  };
}

/** Raw 16-bit PCM as Azure sends it: no header, no framing. */
function pcm(size: number): Uint8Array {
  const bytes = new Uint8Array(size);
  for (let i = 0; i < size; i++) bytes[i] = i % 251;
  return bytes;
}

/** Splits bytes into awkward chunks so 16-bit samples straddle chunk boundaries. */
function chunked(bytes: Uint8Array, size = 3): ReadableStream<Uint8Array> {
  let offset = 0;
  return new ReadableStream({
    pull(controller) {
      if (offset >= bytes.length) {
        controller.close();
        return;
      }
      controller.enqueue(bytes.slice(offset, offset + size));
      offset += size;
    },
  });
}

function audioResponse(body: Uint8Array | ReadableStream<Uint8Array>, extra: Record<string, string> = {}): Response {
  return new Response(body instanceof Uint8Array ? chunked(body, 5) : body, {
    status: 200,
    headers: {
      "Content-Type": "audio/x-wav",
      "X-RequestId": "req-1",
      ...extra,
    },
  });
}

/** Reads the browser's len32-frames stream back into PCM, checking the end marker. */
function unframe(bytes: Uint8Array): { pcm: Uint8Array; sizes: number[]; ended: boolean } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts: Uint8Array[] = [];
  const sizes: number[] = [];
  let offset = 0;
  let ended = false;
  while (offset + 4 <= bytes.length) {
    const size = view.getUint32(offset);
    offset += 4;
    if (size === 0) {
      ended = true;
      break;
    }
    sizes.push(size);
    parts.push(bytes.slice(offset, offset + size));
    offset += size;
  }
  assert.equal(offset, bytes.length, "nothing after the end marker");
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return { pcm: out, sizes, ended };
}

type Call = { url: string; init?: RequestInit };

function fakeFetch(
  tts: (call: Call, n: number) => Response | Promise<Response>,
  options: { user?: boolean; catalogue?: string[] | null } = {},
) {
  const calls: Call[] = [];
  let ttsCalls = 0;
  const fetcher = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) {
      return options.user === false ? new Response("{}", { status: 401 }) : Response.json({ id: USER_ID });
    }
    if (url.endsWith("/cognitiveservices/voices/list")) {
      if (options.catalogue === null) return new Response("down", { status: 503 });
      const ids = options.catalogue ?? BUDDY_VOICES.map((v) => v.id);
      return Response.json([
        ...ids.map((id) => ({ ShortName: id, Locale: "vi-VN" })),
        { ShortName: "en-US-AvaNeural", Locale: "en-US" },
      ]);
    }
    if (url.endsWith("/cognitiveservices/v1")) return tts({ url, init }, ++ttsCalls);
    throw new Error(`unexpected fetch ${url}`);
  };
  return { fetcher, calls, ttsCount: () => ttsCalls };
}

function speakRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("https://edge.example/functions/v1/buddy-voice/speak", {
    method: "POST",
    headers: {
      Origin: ORIGIN,
      "Content-Type": "application/json",
      Authorization: `Bearer ${"t".repeat(40)}`,
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

async function readAll(response: Response): Promise<Uint8Array> {
  return new Uint8Array(await response.arrayBuffer());
}

function ttsCall(calls: Call[]): Call {
  return calls.find((c) => c.url.endsWith("/cognitiveservices/v1"))!;
}

const LINE = "Ồ, bạn quay lại rồi! Mình thử học hai mươi phút với một tờ giấy nhé.";

test("health reports readiness without revealing the key", async () => {
  const ok = await handleVoiceRequest(new Request("https://edge.example/buddy-voice/health"), makeEnv());
  assert.equal(ok.status, 200);
  const text = await ok.text();
  assert.deepEqual(JSON.parse(text), { ready: true, engine: "azure" });
  assert.ok(!text.includes(KEY));

  for (const overrides of [{ AZURE_SPEECH_KEY: "" }, { AZURE_SPEECH_REGION: "" }, { AZURE_SPEECH_REGION: "x.evil" }]) {
    const missing = await handleVoiceRequest(new Request("https://edge.example/buddy-voice/health"), makeEnv(overrides));
    assert.equal(missing.status, 503, JSON.stringify(overrides));
    assert.equal((await missing.json()).ready, false);
  }
});

test("voices lists only the curated voices, checked against the region's Vietnamese voices", async () => {
  const { fetcher, calls } = fakeFetch(() => audioResponse(pcm(4)), { catalogue: [MALE] });
  const response = await handleVoiceRequest(
    new Request("https://edge.example/buddy-voice/voices", { headers: { Origin: ORIGIN } }),
    makeEnv(),
    fetcher,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  const text = await response.text();
  assert.ok(!text.includes(KEY));
  const body = JSON.parse(text);
  assert.equal(body.voices.length, BUDDY_VOICES.length);
  assert.equal(body.voices.find((v: { id: string }) => v.id === FEMALE).available, false);
  assert.equal(body.voices.find((v: { id: string }) => v.id === MALE).available, true);
  assert.deepEqual(body.characters, CHARACTER_VOICES);
  const catalogueCall = calls.find((c) => c.url.endsWith("/voices/list"))!;
  assert.equal(catalogueCall.url, `${SPEECH_HOST}/cognitiveservices/voices/list`);
  assert.equal(new Headers(catalogueCall.init?.headers).get("Ocp-Apim-Subscription-Key"), KEY);
});

test("every character default is a curated voice and both voices are used", () => {
  const ids = Object.values(CHARACTER_VOICES);
  assert.equal(ids.length, 8);
  for (const id of ids) assert.ok(BUDDY_VOICES.some((v) => v.id === id), id);
  assert.deepEqual(new Set(ids), new Set(BUDDY_VOICES.map((v) => v.id)));
});

test("speak refuses other origins and preflights only the allowed one", async () => {
  const { fetcher, calls } = fakeFetch(() => audioResponse(pcm(4)));
  const forbidden = await handleVoiceRequest(
    speakRequest({ character: "fox", text: LINE }, { Origin: "https://evil.example" }),
    makeEnv(),
    fetcher,
  );
  assert.equal(forbidden.status, 403);
  assert.equal(calls.length, 0);

  const preflight = await handleVoiceRequest(
    new Request("https://edge.example/buddy-voice/speak", { method: "OPTIONS", headers: { Origin: ORIGIN } }),
    makeEnv(),
    fetcher,
  );
  assert.equal(preflight.status, 204);
  assert.match(preflight.headers.get("Access-Control-Expose-Headers") ?? "", /X-Sample-Rate/);
});

test("speak validates character, voice, speed and text before any network call", async () => {
  const cases: Array<[unknown, string, number]> = [
    [{ character: "unicorn", text: LINE }, "unsupported_character", 400],
    [{ character: "fox", voice: "some-other-voice", text: LINE }, "unsupported_voice", 400],
    [{ character: "fox", voice: "en-US-AvaNeural", text: LINE }, "unsupported_voice", 400],
    [{ character: "fox", voice: "tri-phuong", text: LINE }, "unsupported_voice", 400],
    [{ character: "fox", speed: 3, text: LINE }, "bad_request", 400],
    [{ character: "fox", text: "a".repeat(400) }, "text_too_long", 413],
    [{ character: "fox", text: "Xem https://example.com nhé bạn" }, "text_rejected", 400],
    [{ character: "fox", text: "12345 67890 ++ == ##" }, "text_rejected", 400],
    [{ character: "fox", text: "đm bạn" }, "text_rejected", 400],
    [{ character: "fox", purpose: "anything", text: LINE }, "bad_request", 400],
    [{ character: "fox" }, "bad_request", 400],
  ];
  for (const [body, code, status] of cases) {
    const { fetcher, calls } = fakeFetch(() => audioResponse(pcm(4)));
    const response = await handleVoiceRequest(speakRequest(body), makeEnv(), fetcher);
    assert.equal(response.status, status, JSON.stringify(body));
    assert.equal((await response.json()).code, code, JSON.stringify(body));
    assert.equal(calls.length, 0, `no network call for ${JSON.stringify(body)}`);
  }
});

test("speak needs a verified Supabase session (guest sessions included)", async () => {
  const { fetcher, ttsCount } = fakeFetch(() => audioResponse(pcm(4)), { user: false });
  const response = await handleVoiceRequest(speakRequest({ character: "owl", text: LINE }), makeEnv(), fetcher);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "session_invalid");
  assert.equal(ttsCount(), 0);

  const noToken = await handleVoiceRequest(
    speakRequest({ character: "owl", text: LINE }, { Authorization: "" }),
    makeEnv(),
    fakeFetch(() => audioResponse(pcm(4))).fetcher,
  );
  assert.equal(noToken.status, 401);
});

test("speak sends SSML with the server-side key and streams Azure's PCM to the browser as len32 frames", async () => {
  const audio = pcm(10);
  const { fetcher, calls } = fakeFetch(() => audioResponse(chunked(audio, 3)));
  const env = makeEnv();
  const response = await handleVoiceRequest(
    speakRequest({ character: "cat", text: `[cười] ${LINE} <break time="1s"/>`, speed: 1.1, purpose: "reply" }),
    env,
    fetcher,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Sample-Rate"), "24000");
  assert.equal(response.headers.get("X-Audio-Format"), "pcm_s16le");
  assert.equal(response.headers.get("X-Stream-Format"), "len32-frames");
  assert.equal(response.headers.get("X-Voice-Id"), FEMALE);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const out = unframe(await readAll(response));
  assert.equal(out.ended, true);
  assert.deepEqual(out.pcm, audio);
  for (const size of out.sizes) assert.equal(size % 2, 0, "whole 16-bit samples only");
  for (const [name, value] of response.headers) assert.ok(!value.includes(KEY), name);

  const tts = ttsCall(calls);
  assert.equal(tts.url, `${SPEECH_HOST}/cognitiveservices/v1`);
  const headers = new Headers(tts.init?.headers);
  assert.equal(headers.get("Ocp-Apim-Subscription-Key"), KEY);
  assert.equal(headers.get("Content-Type"), "application/ssml+xml");
  assert.equal(headers.get("X-Microsoft-OutputFormat"), AZURE_OUTPUT_FORMAT);
  assert.equal(AZURE_OUTPUT_FORMAT, "raw-24khz-16bit-mono-pcm");
  assert.equal(
    tts.init?.body,
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="vi-VN">` +
      `<voice name="${FEMALE}"><prosody rate="+10%">${LINE}</prosody></voice></speak>`,
  );
  const usage = env.USAGE.snapshot();
  assert.equal(usage.ok, 1);
  assert.equal(usage.billedChars, [...LINE].length);
});

test("SSML escapes the text and turns the speed into a prosody rate", () => {
  const ssml = speechSsml({ voiceId: MALE, speed: 0.9, text: `Tom & Jerry "nói" 'nhỏ'` });
  assert.match(ssml, /<prosody rate="-10%">Tom &amp; Jerry &quot;nói&quot; &apos;nhỏ&apos;<\/prosody>/);
  assert.match(speechSsml({ voiceId: MALE, speed: 1, text: "a" }), /rate="\+0%"/);
});

test("long audio is split into frames no larger than 64 KiB", async () => {
  const audio = pcm(70_000);
  const { fetcher } = fakeFetch(() => audioResponse(chunked(audio, 70_000)));
  const response = await handleVoiceRequest(speakRequest({ character: "fox", text: LINE }), makeEnv(), fetcher);
  const out = unframe(await readAll(response));
  assert.deepEqual(out.sizes, [65_536, 70_000 - 65_536]);
  assert.deepEqual(out.pcm, audio);
  assert.equal(out.ended, true);
});

test("a manual voice from the curated list overrides the character default", async () => {
  assert.equal(CHARACTER_VOICES.fox, MALE);
  const { fetcher, calls } = fakeFetch(() => audioResponse(pcm(2)));
  const response = await handleVoiceRequest(
    speakRequest({ character: "fox", voice: FEMALE, text: LINE }),
    makeEnv(),
    fetcher,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Voice-Id"), FEMALE);
  await readAll(response);
  assert.match(String(ttsCall(calls).init?.body), new RegExp(`<voice name="${FEMALE}">`));
});

test("audio that is empty or ends mid-sample is ended with an error and refunded", async () => {
  for (const bad of [pcm(0), pcm(7)]) {
    const env = makeEnv();
    const { fetcher } = fakeFetch(() => audioResponse(bad));
    const response = await handleVoiceRequest(speakRequest({ character: "fox", text: LINE }), env, fetcher);
    assert.equal(response.status, 200);
    await assert.rejects(readAll(response));
    const usage = env.USAGE.snapshot();
    assert.equal(usage.failed, 1);
    assert.equal(usage.billedChars, 0);
    // Characters were given back: a full day's allowance is still available.
    const again = env.USAGE.consume(USER_ID, env.LIMITS.userCharsPerDay, env.LIMITS);
    assert.equal(again.allowed, true);
  }
});

test("Azure errors become safe codes without upstream details", async () => {
  const detail = "Quota exceeded for subscription x@y account";
  const cases: Array<[() => Response, string, number]> = [
    [() => new Response(detail, { status: 401 }), "voice_auth", 503],
    [() => new Response(detail, { status: 403 }), "voice_credits", 503],
    [() => new Response(detail, { status: 400 }), "voice_rejected", 502],
    [() => new Response(detail, { status: 413 }), "text_too_long", 413],
    [() => new Response(detail, { status: 429, headers: { "Retry-After": "30" } }), "voice_limit", 429],
    [() => new Response(detail, { status: 500 }), "voice_unavailable", 502],
  ];
  for (const [upstream, code, status] of cases) {
    const env = makeEnv();
    const { fetcher } = fakeFetch(upstream);
    const response = await handleVoiceRequest(speakRequest({ character: "rabbit", text: LINE }), env, fetcher);
    assert.equal(response.status, status, code);
    const text = await response.text();
    assert.equal(JSON.parse(text).code, code);
    assert.ok(!/Quota|subscription|account|x@y/.test(text), text);
    if (code === "voice_limit") assert.equal(response.headers.get("Retry-After"), "30");
    assert.equal(env.USAGE.snapshot().failed, 1);
    assert.equal(env.USAGE.consume(USER_ID, env.LIMITS.userCharsPerDay, env.LIMITS).allowed, true);
  }
});

test("a quick 503 from Azure is retried once; 429 is never retried", async () => {
  const busy = fakeFetch((_call, n) => (n === 1 ? new Response("busy", { status: 503 }) : audioResponse(pcm(4))));
  const ok = await handleVoiceRequest(speakRequest({ character: "panda", text: LINE }), makeEnv(), busy.fetcher);
  assert.equal(ok.status, 200);
  await readAll(ok);
  assert.equal(busy.ttsCount(), 2);

  const stillBusy = fakeFetch(() => new Response("busy", { status: 503 }));
  const busyTwice = await handleVoiceRequest(speakRequest({ character: "panda", text: LINE }), makeEnv(), stillBusy.fetcher);
  assert.equal(busyTwice.status, 503);
  assert.equal((await busyTwice.json()).code, "voice_busy");
  assert.equal(stillBusy.ttsCount(), 2);

  const limited = fakeFetch(() => new Response("{}", { status: 429 }));
  const refused = await handleVoiceRequest(speakRequest({ character: "panda", text: LINE }), makeEnv(), limited.fetcher);
  assert.equal(refused.status, 429);
  assert.equal(limited.ttsCount(), 1);
});

test("network failures map to their own code after one retry", async () => {
  const down = fakeFetch(() => {
    throw new TypeError("network down");
  });
  const response = await handleVoiceRequest(speakRequest({ character: "dragon", text: LINE }), makeEnv(), down.fetcher);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "upstream_unreachable");
  assert.equal(down.ttsCount(), 2);
});

test("compressed or text responses are refused instead of played as PCM", async () => {
  for (const type of ["audio/mpeg", "audio/ogg; codecs=opus", "application/json", "text/plain"]) {
    const env = makeEnv();
    const { fetcher } = fakeFetch(() => audioResponse(pcm(4), { "Content-Type": type }));
    const response = await handleVoiceRequest(speakRequest({ character: "fox", text: LINE }), env, fetcher);
    assert.equal(response.status, 502, type);
    assert.equal((await response.json()).code, "invalid_audio", type);
    assert.equal(env.USAGE.snapshot().failed, 1);
  }
});

test("a voice missing from the region's voice list is refused before synthesis", async () => {
  const { fetcher, ttsCount } = fakeFetch(() => audioResponse(pcm(4)), { catalogue: [FEMALE] });
  const response = await handleVoiceRequest(speakRequest({ character: "fox", text: LINE }), makeEnv(), fetcher);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "unsupported_voice");
  assert.equal(ttsCount(), 0);
});

test("an unreachable voice list does not block speech", async () => {
  const { fetcher, ttsCount } = fakeFetch(() => audioResponse(pcm(4)), { catalogue: null });
  const response = await handleVoiceRequest(speakRequest({ character: "fox", text: LINE }), makeEnv(), fetcher);
  assert.equal(response.status, 200);
  assert.equal(unframe(await readAll(response)).ended, true);
  assert.equal(ttsCount(), 1);
});

test("previews always speak the server's own text and are served from cache the second time", async () => {
  const audio = pcm(12);
  const { fetcher, calls, ttsCount } = fakeFetch(() => audioResponse(audio));
  const env = makeEnv();
  const first = await handleVoiceRequest(
    speakRequest({ character: "owl", purpose: "preview", text: "Đọc câu tùy ý của mình đi" }),
    env,
    fetcher,
  );
  const firstBytes = await readAll(first);
  assert.deepEqual(unframe(firstBytes).pcm, audio);
  const ssml = String(ttsCall(calls).init?.body);
  assert.ok(ssml.includes(PREVIEW_TEXT), ssml);
  assert.ok(!ssml.includes("tùy ý"), ssml);
  const second = await handleVoiceRequest(speakRequest({ character: "owl", purpose: "preview" }), env, fetcher);
  assert.equal(second.status, 200);
  assert.deepEqual(await readAll(second), firstBytes);
  assert.equal(ttsCount(), 1);
  assert.equal(env.USAGE.snapshot().previewHits, 1);
});

test("cancelling the response stops the Azure request and refunds it", async () => {
  let upstreamSignal: AbortSignal | undefined;
  const endless = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3, 4]));
    },
  });
  const env = makeEnv();
  const { fetcher } = fakeFetch((call) => {
    upstreamSignal = call.init?.signal ?? undefined;
    return audioResponse(endless);
  });
  const response = await handleVoiceRequest(speakRequest({ character: "axolotl", text: LINE }), env, fetcher);
  const reader = response.body!.getReader();
  await reader.read();
  await reader.cancel();
  assert.equal(upstreamSignal?.aborted, true);
  assert.equal(env.USAGE.snapshot().cancelled, 1);
  assert.equal(env.USAGE.consume(USER_ID, env.LIMITS.userCharsPerDay, env.LIMITS).allowed, true);
});

test("quotas: hourly requests per user, daily characters and the per-minute site cap", () => {
  let now = Date.UTC(2026, 11, 4, 3, 0, 0);
  const usage = new VoiceUsage(() => now);
  const limits = { ...DEFAULT_VOICE_LIMITS, userRequestsPerHour: 2, userCharsPerDay: 300, globalRequestsPerMinute: 3 };
  assert.equal(usage.consume("a", 100, limits).allowed, true);
  assert.equal(usage.consume("a", 100, limits).allowed, true);
  const hourly = usage.consume("a", 50, limits);
  assert.equal(hourly.allowed, false);
  assert.equal(hourly.allowed === false && hourly.code, "rate_limited");

  now += 3_600_000;
  const daily = usage.consume("a", 150, limits);
  assert.equal(daily.allowed === false && daily.code, "daily_limit");
  assert.equal(usage.consume("a", 100, limits).allowed, true);

  assert.equal(usage.consume("b", 50, limits).allowed, true);
  assert.equal(usage.consume("c", 50, limits).allowed, true);
  const site = usage.consume("d", 50, limits);
  assert.equal(site.allowed === false && site.code, "rate_limited");

  // A new day in Vietnam (UTC+7) resets the character allowance.
  now = Date.UTC(2026, 11, 4, 17, 0, 1);
  assert.equal(vietnamDay(now), "2026-12-05");
  assert.equal(usage.consume("a", 300, limits).allowed, true);
});

test("the default site caps stay inside Azure's free tier", () => {
  // F0: 500,000 characters a month and 20 requests a minute.
  assert.ok(DEFAULT_VOICE_LIMITS.globalCharsPerDay * 31 <= 500_000);
  assert.ok(DEFAULT_VOICE_LIMITS.globalRequestsPerMinute <= 20);
});

test("limits can be tuned from environment variables within safe bounds", () => {
  const read = (name: string) =>
    ({ VOICE_MAX_CHARS: "200", VOICE_USER_CHARS_PER_DAY: "abc", VOICE_GLOBAL_REQUESTS_PER_MINUTE: "100000" })[name] ?? "";
  const limits = limitsFromEnv(read);
  assert.equal(limits.maxTextChars, 200);
  assert.equal(limits.userCharsPerDay, DEFAULT_VOICE_LIMITS.userCharsPerDay);
  assert.equal(limits.globalRequestsPerMinute, DEFAULT_VOICE_LIMITS.globalRequestsPerMinute);
});

test("text clean-up removes tags, markup and invisible characters", () => {
  assert.equal(cleanSpeechText(" A​ lô [cười]  <speak>bạn</speak>\n nhé "), "A lô bạn nhé");
  const parsed = validateSpeakBody({ character: "penguin", text: "Ừm… mình nghĩ bạn làm được đó!" }, DEFAULT_VOICE_LIMITS);
  assert.equal(parsed.voiceId, MALE);
  assert.equal(parsed.purpose, "reply");
  assert.equal(parsed.speed, 1);
});

test("the function source never contains a real key and never logs text", async () => {
  const { readFile } = await import("node:fs/promises");
  for (const file of ["handler.ts", "voices.ts", "index.ts"]) {
    const source = await readFile(new URL(`../buddy-voice/${file}`, import.meta.url), "utf8");
    assert.ok(!/\b[0-9a-f]{32}\b/i.test(source), `${file} holds something shaped like an Azure key`);
    assert.ok(!/log\([^)]*text:/.test(source), file);
  }
  const index = await readFile(new URL("../buddy-voice/index.ts", import.meta.url), "utf8");
  assert.match(index, /Deno\.env\.get\(name\)/);
  assert.match(index, /read\("AZURE_SPEECH_KEY"\)/);
  assert.match(index, /read\("AZURE_SPEECH_REGION"\)/);
});
