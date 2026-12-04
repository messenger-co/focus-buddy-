import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MODERATION_MODEL,
  ModerationQuota,
  handleModerateRequest,
  type ModerateEnv,
} from "../moderate/handler.ts";

function makeEnv(overrides: Partial<ModerateEnv> = {}): ModerateEnv {
  return {
    SUPABASE_URL: "https://demo.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_demo_key",
    ALLOWED_ORIGIN: "https://messenger-co.github.io",
    GROQ_MODERATION_API_KEY: "gsk_separate_moderation_key_123",
    GROQ_MODERATION_MODEL: DEFAULT_MODERATION_MODEL,
    QUOTA: new ModerationQuota(),
    ...overrides,
  };
}

test("moderate health reports ready when separate GROQ_MODERATION_API_KEY is configured", async () => {
  const res = await handleModerateRequest(
    new Request("https://demo.supabase.co/functions/v1/moderate/health", {
      method: "GET",
      headers: { Origin: "https://messenger-co.github.io" },
    }),
    makeEnv(),
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ready: boolean; engine: string; model: string };
  assert.equal(body.ready, true);
  assert.equal(body.engine, "groq");
  assert.equal(body.model, DEFAULT_MODERATION_MODEL);
});

test("moderate health returns 503 when GROQ_MODERATION_API_KEY is missing", async () => {
  const res = await handleModerateRequest(
    new Request("https://demo.supabase.co/functions/v1/moderate/health", {
      method: "GET",
    }),
    makeEnv({ GROQ_MODERATION_API_KEY: "" }),
  );
  assert.equal(res.status, 503);
});

test("moderate POST authenticates user and calls Groq with GROQ_MODERATION_API_KEY", async () => {
  let groqAuth = "";
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/auth/v1/user")) {
      return new Response(
        JSON.stringify({ id: "11111111-2222-3333-4444-555555555555" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.includes("api.groq.com")) {
      groqAuth = String(
        (init?.headers as Record<string, string>)?.Authorization || "",
      );
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  decision: "allow",
                  category: "safe",
                  reason: "Câu hỏi học tập hợp lệ.",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };

  const res = await handleModerateRequest(
    new Request("https://demo.supabase.co/functions/v1/moderate", {
      method: "POST",
      headers: {
        Origin: "https://messenger-co.github.io",
        Authorization: "Bearer valid_test_jwt_token_1234567890",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: "Giải giúp mình bài hình học nhé", channel: "toan" }),
    }),
    makeEnv(),
    fetcher,
  );

  assert.equal(res.status, 200);
  assert.equal(groqAuth, "Bearer gsk_separate_moderation_key_123");
  const json = (await res.json()) as { decision: string; engine: string };
  assert.equal(json.decision, "allow");
  assert.equal(json.engine, "groq");
});

test("moderate accepts any origin listed in a comma-separated ALLOWED_ORIGIN", async () => {
  const env = makeEnv({
    ALLOWED_ORIGIN: "https://messenger-co.github.io,http://localhost:5173",
  });
  const fetcher: typeof fetch = async (input) =>
    String(input).endsWith("/auth/v1/user")
      ? Response.json({ id: "11111111-2222-3333-4444-555555555555" })
      : Response.json({
          choices: [{ message: { content: '{"decision":"allow","category":"safe","reason":"ok"}' } }],
        });
  for (const origin of ["https://messenger-co.github.io", "http://localhost:5173"]) {
    const res = await handleModerateRequest(
      new Request("https://demo.supabase.co/functions/v1/moderate", {
        method: "POST",
        headers: {
          Origin: origin,
          Authorization: "Bearer valid_test_jwt_token_1234567890",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: "Bài 2 làm sao nhỉ?", channel: "toan" }),
      }),
      env,
      fetcher,
    );
    assert.equal(res.status, 200, origin);
    assert.equal(res.headers.get("Access-Control-Allow-Origin"), origin);
  }
  const denied = await handleModerateRequest(
    new Request("https://demo.supabase.co/functions/v1/moderate", {
      method: "POST",
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      body: "{}",
    }),
    env,
    fetcher,
  );
  assert.equal(denied.status, 403);
});

test("moderate reports a busy auth service as 503, not as a bad session", async () => {
  const res = await handleModerateRequest(
    new Request("https://demo.supabase.co/functions/v1/moderate", {
      method: "POST",
      headers: {
        Origin: "https://messenger-co.github.io",
        Authorization: "Bearer valid_test_jwt_token_1234567890",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: "Chào cả nhóm", channel: "tu-hoc" }),
    }),
    makeEnv(),
    async () => new Response("down", { status: 503 }),
  );
  assert.equal(res.status, 503);
});

test("moderate swaps a retired GROQ_MODERATION_MODEL for gpt-oss and asks for a JSON verdict", async () => {
  const env = makeEnv({ GROQ_MODERATION_MODEL: "meta-llama/llama-guard-4-12b" });
  let sent: Record<string, unknown> = {};
  const fetcher: typeof fetch = async (input, init) => {
    if (String(input).endsWith("/auth/v1/user")) {
      return Response.json({ id: "11111111-2222-3333-4444-555555555555" });
    }
    sent = JSON.parse(String(init?.body));
    return Response.json({
      choices: [{ message: { content: '{"decision":"block","category":"harassment","reason":"x"}' } }],
    });
  };
  const res = await handleModerateRequest(
    new Request("https://demo.supabase.co/functions/v1/moderate", {
      method: "POST",
      headers: {
        Origin: env.ALLOWED_ORIGIN.split(",")[0],
        Authorization: "Bearer valid_test_jwt_token_1234567890",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: "nigge", channel: "tu-hoc" }),
    }),
    env,
    fetcher,
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.decision, "block");
  assert.equal(body.model, "openai/gpt-oss-20b");
  assert.equal(sent.model, "openai/gpt-oss-20b");
  assert.deepEqual(sent.response_format, { type: "json_object" });
});
