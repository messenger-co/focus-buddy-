import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { inTurn, TOO_MANY } from "./account/inTurn";
import { cloudFetch } from "./cloudFetch";

const part = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, "");
const login = (name: string, expires_at: number) => ({
  access_token: `${part({ alg: "HS256", typ: "JWT" })}.${part({ sub: "u1", exp: expires_at })}.c2ln`,
  refresh_token: name,
  token_type: "bearer",
  expires_in: 3600,
  expires_at,
  user: { id: "u1", aud: "authenticated", email: "minhanh8a@hocsinh.focus-buddy.invalid", app_metadata: {}, user_metadata: {}, created_at: "2026-12-28T00:00:00Z" },
});
const crowd = () => new Response(JSON.stringify({ code: 429, error_code: TOO_MANY, msg: "Request rate limit reached" }), { status: 429 });
const now = () => Math.floor(Date.now() / 1000);

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps a student signed in when a school renews too many logins at once", async () => {
  let refused = 0;
  vi.stubGlobal("fetch", vi.fn(async () => (refused++ < 2 ? crowd() : new Response(JSON.stringify(login("new", now() + 3600))))));
  localStorage.setItem("login", JSON.stringify(login("old", now() - 60)));
  const client = createClient("https://abcdefghijklmnopqrst.supabase.co", "sb_publishable_test", {
    auth: { storageKey: "login", autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: cloudFetch },
  });
  const heard: string[] = [];
  client.auth.onAuthStateChange((event) => void heard.push(event));
  const { data } = await client.auth.getSession();
  expect(data.session?.refresh_token).toBe("new");
  expect(refused).toBe(3);
  expect(heard).not.toContain("SIGNED_OUT");
});

it("leaves every other answer as it is, so that signing up can wait in line", async () => {
  const answer = crowd();
  vi.stubGlobal("fetch", vi.fn(async () => answer));
  expect(await cloudFetch("https://x.supabase.co/auth/v1/signup")).toBe(answer);
  expect(await cloudFetch("https://x.supabase.co/auth/v1/token?grant_type=password")).toBe(answer);
});

it.each([
  ["as the server comes, one every 10 seconds", 10_000, 4 * 60],
  ["with the limit raised to 300 in 5 minutes, one every second", 1_000, 40],
])("a class of 47 behind one address all gets in, %s", async (_, refill, within) => {
  vi.useFakeTimers();
  const start = Date.now();
  // Supabase's own rule: a bucket of 30 that fills again at an even pace.
  const bucket = { left: 30, at: start };
  const signUp = async () => {
    bucket.left = Math.min(30, bucket.left + (Date.now() - bucket.at) / refill);
    bucket.at = Date.now();
    if (bucket.left < 1) throw Object.assign(new Error("too many"), { code: TOO_MANY });
    bucket.left -= 1;
    return Date.now() - start;
  };
  const line = Promise.all(Array.from({ length: 47 }, () => inTurn(signUp, () => {}, new AbortController().signal)));
  await vi.advanceTimersByTimeAsync(6 * 60_000);
  const waits = await line;
  expect(waits.filter((ms) => ms === 0)).toHaveLength(30);
  expect(Math.max(...waits) / 1000).toBeLessThan(within);
});
