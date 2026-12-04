import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_VOICE_LIMITS,
  MIN_BILLED_CHARS,
  PreviewCache,
  VoiceCatalogue,
  VoiceUsage,
  cleanSpeechText,
  handleVoiceRequest,
  limitsFromEnv,
  validateSpeakBody,
  vietnamDay,
  type VoiceEnv,
} from "../buddy-voice/handler.ts";
import { BUDDY_VOICES, CHARACTER_VOICES, PREVIEW_TEXT } from "../buddy-voice/voices.ts";

const USER_ID = "22222222-2222-4222-8222-222222222222";
const ORIGIN = "https://example.github.io";
const KEY = "vn_sk_private_test_key_must_not_leak";

function makeEnv(overrides: Partial<VoiceEnv> = {}): VoiceEnv {
  return {
    SUPABASE_URL: "https://test-project.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test_only",
    ALLOWED_ORIGIN: ORIGIN,
    VIENEU_API_KEY: KEY,
    LIMITS: { ...DEFAULT_VOICE_LIMITS },
    USAGE: new VoiceUsage(),
    CATALOGUE: new VoiceCatalogue(),
    PREVIEWS: new PreviewCache(),
    ...overrides,
  };
}

/** VieNeu-style stream: len32 frames of 16-bit PCM, then the zero-length end marker. */
function frames(sizes: number[], end = true): Uint8Array {
  const parts: number[] = [];
  for (const size of sizes) {
    parts.push((size >>> 24) & 255, (size >>> 16) & 255, (size >>> 8) & 255, size & 255);
    for (let i = 0; i < size; i++) parts.push(i % 251);
  }
  if (end) parts.push(0, 0, 0, 0);
  return new Uint8Array(parts);
}

/** Splits bytes into awkward chunks so frame headers straddle chunk boundaries. */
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

function pcmResponse(body: Uint8Array | ReadableStream<Uint8Array>, extra: Record<string, string> = {}): Response {
  return new Response(body instanceof Uint8Array ? chunked(body, 5) : body, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "X-Output-Format": "pcm",
      "X-Stream-Format": "len32-frames",
      "X-Sample-Rate": "24000",
      "X-Request-Id": "req-1",
      ...extra,
    },
  });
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
    if (url.includes("/api/v1/voices")) {
      if (options.catalogue === null) return new Response("down", { status: 503 });
      const ids = options.catalogue ?? BUDDY_VOICES.map((v) => v.id);
      return Response.json({ voices: ids.map((id) => ({ id, engine: "v4" })), count: ids.length });
    }
    if (url.endsWith("/api/v1/tts/stream")) return tts({ url, init }, ++ttsCalls);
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

const LINE = "Ồ, bạn quay lại rồi! Mình thử học hai mươi phút với một tờ giấy nhé.";

test("health reports readiness without revealing the key", async () => {
  const ok = await handleVoiceRequest(new Request("https://edge.example/buddy-voice/health"), makeEnv());
  assert.equal(ok.status, 200);
  const text = await ok.text();
  assert.deepEqual(JSON.parse(text), { ready: true, engine: "v4" });
  assert.ok(!text.includes(KEY));

  const missing = await handleVoiceRequest(
    new Request("https://edge.example/buddy-voice/health"),
    makeEnv({ VIENEU_API_KEY: "" }),
  );
  assert.equal(missing.status, 503);
  assert.equal((await missing.json()).ready, false);
});

test("voices lists only the curated voices, checked against the live catalogue without the key", async () => {
  const { fetcher, calls } = fakeFetch(() => pcmResponse(frames([4])), {
    catalogue: BUDDY_VOICES.filter((v) => v.id !== "ai-trinh").map((v) => v.id),
  });
  const response = await handleVoiceRequest(
    new Request("https://edge.example/buddy-voice/voices", { headers: { Origin: ORIGIN } }),
    makeEnv(),
    fetcher,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), ORIGIN);
  const body = await response.json();
  assert.equal(body.voices.length, BUDDY_VOICES.length);
  assert.equal(body.voices.find((v: { id: string }) => v.id === "ai-trinh").available, false);
  assert.equal(body.voices.find((v: { id: string }) => v.id === "bich-dao").available, true);
  assert.deepEqual(body.characters, CHARACTER_VOICES);
  const catalogueCall = calls.find((c) => c.url.includes("/voices"))!;
  assert.equal(catalogueCall.url, "https://api.vieneu.io/api/v1/voices?engine=v4");
  assert.equal(new Headers(catalogueCall.init?.headers).get("Authorization"), null);
});

test("every character default is a curated voice and all eight are different", () => {
  const ids = Object.values(CHARACTER_VOICES);
  assert.equal(ids.length, 8);
  assert.equal(new Set(ids).size, 8);
  for (const id of ids) assert.ok(BUDDY_VOICES.some((v) => v.id === id), id);
});

test("speak refuses other origins and preflights only the allowed one", async () => {
  const { fetcher, calls } = fakeFetch(() => pcmResponse(frames([4])));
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
    [{ character: "fox", voice: "alloy", text: LINE }, "unsupported_voice", 400],
    [{ character: "fox", speed: 3, text: LINE }, "bad_request", 400],
    [{ character: "fox", text: "a".repeat(400) }, "text_too_long", 413],
    [{ character: "fox", text: "Xem https://example.com nhé bạn" }, "text_rejected", 400],
    [{ character: "fox", text: "12345 67890 ++ == ##" }, "text_rejected", 400],
    [{ character: "fox", text: "đm bạn" }, "text_rejected", 400],
    [{ character: "fox", purpose: "anything", text: LINE }, "bad_request", 400],
    [{ character: "fox" }, "bad_request", 400],
  ];
  for (const [body, code, status] of cases) {
    const { fetcher, calls } = fakeFetch(() => pcmResponse(frames([4])));
    const response = await handleVoiceRequest(speakRequest(body), makeEnv(), fetcher);
    assert.equal(response.status, status, JSON.stringify(body));
    assert.equal((await response.json()).code, code, JSON.stringify(body));
    assert.equal(calls.length, 0, `no network call for ${JSON.stringify(body)}`);
  }
});

test("speak needs a verified Supabase session (guest sessions included)", async () => {
  const { fetcher, ttsCount } = fakeFetch(() => pcmResponse(frames([4])), { user: false });
  const response = await handleVoiceRequest(speakRequest({ character: "owl", text: LINE }), makeEnv(), fetcher);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).code, "session_invalid");
  assert.equal(ttsCount(), 0);

  const noToken = await handleVoiceRequest(
    speakRequest({ character: "owl", text: LINE }, { Authorization: "" }),
    makeEnv(),
    fakeFetch(() => pcmResponse(frames([4]))).fetcher,
  );
  assert.equal(noToken.status, 401);
});

test("speak streams VieNeu v4 PCM frames through with the server-side key and the mapped voice", async () => {
  const stream = frames([6, 10]);
  const { fetcher, calls } = fakeFetch(() => pcmResponse(stream));
  const env = makeEnv();
  const response = await handleVoiceRequest(
    speakRequest({ character: "cat", text: `[cười] ${LINE} <break time="1s"/>`, speed: 1.1, purpose: "reply" }),
    env,
    fetcher,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Sample-Rate"), "24000");
  assert.equal(response.headers.get("X-Voice-Id"), "bich-dao");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const bytes = await readAll(response);
  assert.deepEqual(bytes, stream);
  for (const [name, value] of response.headers) assert.ok(!value.includes(KEY), name);

  const tts = calls.find((c) => c.url.endsWith("/tts/stream"))!;
  assert.equal(tts.url, "https://api.vieneu.io/api/v1/tts/stream");
  assert.equal(new Headers(tts.init?.headers).get("Authorization"), `Bearer ${KEY}`);
  const sent = JSON.parse(String(tts.init?.body));
  assert.deepEqual(sent, {
    text: LINE,
    voiceId: "bich-dao",
    engine: "v4",
    outputFormat: "pcm",
    sampleRate: 24000,
    speed: 1.1,
    aiRefine: false,
  });
  const usage = env.USAGE.snapshot();
  assert.equal(usage.ok, 1);
  assert.equal(usage.billedChars, Math.max(MIN_BILLED_CHARS, [...LINE].length));
});

test("a manual voice from the curated list overrides the character default", async () => {
  const { fetcher, calls } = fakeFetch(() => pcmResponse(frames([2])));
  const response = await handleVoiceRequest(
    speakRequest({ character: "fox", voice: "lan-huong", text: LINE }),
    makeEnv(),
    fetcher,
  );
  assert.equal(response.status, 200);
  await readAll(response);
  const sent = JSON.parse(String(calls.find((c) => c.url.endsWith("/tts/stream"))!.init?.body));
  assert.equal(sent.voiceId, "lan-huong");
});

test("a stream without its end marker or with a broken frame is ended with an error and refunded", async () => {
  for (const bad of [frames([8], false), frames([7])]) {
    const env = makeEnv();
    const { fetcher } = fakeFetch(() => pcmResponse(bad));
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

test("VieNeu errors become safe codes without upstream details", async () => {
  const cases: Array<[Response, string, number]> = [
    [Response.json({ statusCode: 401, message: "API key revoked for account x@y" }, { status: 401 }), "voice_auth", 503],
    [Response.json({ statusCode: 403, message: "grant out of tokens" }, { status: 403 }), "voice_credits", 503],
    [
      Response.json({ statusCode: 400, message: 'Voice "x" is not available on engine "v4".' }, { status: 400 }),
      "unsupported_voice",
      400,
    ],
    [Response.json({ statusCode: 400, message: "bad format" }, { status: 400 }), "voice_rejected", 502],
    [new Response("{}", { status: 429, headers: { "Retry-After": "30" } }), "voice_limit", 429],
    [new Response("{}", { status: 500 }), "voice_unavailable", 502],
  ];
  for (const [upstream, code, status] of cases) {
    const env = makeEnv();
    const { fetcher } = fakeFetch(() => upstream.clone());
    const response = await handleVoiceRequest(speakRequest({ character: "rabbit", text: LINE }), env, fetcher);
    assert.equal(response.status, status, code);
    const text = await response.text();
    assert.equal(JSON.parse(text).code, code);
    assert.ok(!/revoked|grant|account|x@y/.test(text), text);
    if (code === "voice_limit") assert.equal(response.headers.get("Retry-After"), "30");
    assert.equal(env.USAGE.snapshot().failed, 1);
  }
});

test("a quick 503 from VieNeu is retried once; 429 is never retried", async () => {
  const busy = fakeFetch((_call, n) =>
    n === 1 ? Response.json({ code: "STREAM_BUSY" }, { status: 503 }) : pcmResponse(frames([4])),
  );
  const ok = await handleVoiceRequest(speakRequest({ character: "panda", text: LINE }), makeEnv(), busy.fetcher);
  assert.equal(ok.status, 200);
  await readAll(ok);
  assert.equal(busy.ttsCount(), 2);

  const limited = fakeFetch(() => new Response("{}", { status: 429 }));
  const refused = await handleVoiceRequest(speakRequest({ character: "panda", text: LINE }), makeEnv(), limited.fetcher);
  assert.equal(refused.status, 429);
  assert.equal(limited.ttsCount(), 1);
});

test("network failures and timeouts map to their own codes", async () => {
  const down = fakeFetch(() => {
    throw new TypeError("network down");
  });
  const response = await handleVoiceRequest(speakRequest({ character: "dragon", text: LINE }), makeEnv(), down.fetcher);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "upstream_unreachable");
  assert.equal(down.ttsCount(), 2);
});

test("unexpected audio formats are refused", async () => {
  const { fetcher } = fakeFetch(() => pcmResponse(frames([4]), { "X-Output-Format": "mp3" }));
  const response = await handleVoiceRequest(speakRequest({ character: "fox", text: LINE }), makeEnv(), fetcher);
  assert.equal(response.status, 502);
  assert.equal((await response.json()).code, "invalid_audio");
});

test("a voice missing from the live catalogue is refused before synthesis", async () => {
  const { fetcher, ttsCount } = fakeFetch(() => pcmResponse(frames([4])), {
    catalogue: BUDDY_VOICES.filter((v) => v.id !== "tri-phuong").map((v) => v.id),
  });
  const response = await handleVoiceRequest(speakRequest({ character: "fox", text: LINE }), makeEnv(), fetcher);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).code, "unsupported_voice");
  assert.equal(ttsCount(), 0);
});

test("previews always speak the server's own text and are served from cache the second time", async () => {
  const stream = frames([12]);
  const { fetcher, calls, ttsCount } = fakeFetch(() => pcmResponse(stream));
  const env = makeEnv();
  const first = await handleVoiceRequest(
    speakRequest({ character: "owl", purpose: "preview", text: "Đọc câu tùy ý của mình đi" }),
    env,
    fetcher,
  );
  assert.deepEqual(await readAll(first), stream);
  assert.equal(JSON.parse(String(calls.find((c) => c.url.endsWith("/tts/stream"))!.init?.body)).text, PREVIEW_TEXT);
  const second = await handleVoiceRequest(speakRequest({ character: "owl", purpose: "preview" }), env, fetcher);
  assert.equal(second.status, 200);
  assert.deepEqual(await readAll(second), stream);
  assert.equal(ttsCount(), 1);
  assert.equal(env.USAGE.snapshot().previewHits, 1);
});

test("cancelling the response stops the VieNeu request and refunds it", async () => {
  let upstreamSignal: AbortSignal | undefined;
  let pulls = 0;
  const endless = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulls++;
      controller.enqueue(pulls === 1 ? new Uint8Array([0, 0, 0, 8, 1, 2]) : new Uint8Array([3, 4]));
    },
  });
  const env = makeEnv();
  const { fetcher } = fakeFetch((call) => {
    upstreamSignal = call.init?.signal ?? undefined;
    return pcmResponse(endless);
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

test("limits can be tuned from environment variables within safe bounds", () => {
  const read = (name: string) =>
    ({ VOICE_MAX_CHARS: "200", VOICE_USER_CHARS_PER_DAY: "abc", VOICE_GLOBAL_REQUESTS_PER_MINUTE: "100000" })[name] ?? "";
  const limits = limitsFromEnv(read);
  assert.equal(limits.maxTextChars, 200);
  assert.equal(limits.userCharsPerDay, DEFAULT_VOICE_LIMITS.userCharsPerDay);
  assert.equal(limits.globalRequestsPerMinute, DEFAULT_VOICE_LIMITS.globalRequestsPerMinute);
});

test("text clean-up removes tags, markup and invisible characters", () => {
  assert.equal(cleanSpeechText(" A\u200b lô [cười]  <speak>bạn</speak>\n nhé "), "A lô bạn nhé");
  const parsed = validateSpeakBody({ character: "penguin", text: "Ừm… mình nghĩ bạn làm được đó!" }, DEFAULT_VOICE_LIMITS);
  assert.equal(parsed.voiceId, "hoang-nam");
  assert.equal(parsed.purpose, "reply");
  assert.equal(parsed.speed, 1);
});

test("the function source never contains a real key and never logs text", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../buddy-voice/handler.ts", import.meta.url), "utf8");
  assert.ok(!/vn_(?:sk|test)_[A-Za-z0-9]{8,}/.test(source));
  assert.ok(!/log\([^)]*text:/.test(source));
  const index = await readFile(new URL("../buddy-voice/index.ts", import.meta.url), "utf8");
  assert.match(index, /Deno\.env\.get\(name\)/);
  assert.match(index, /read\("VIENEU_API_KEY"\)/);
});
