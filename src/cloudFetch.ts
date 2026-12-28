/**
 * A login is renewed every hour, and the server renews only so many at once from one address, which
 * a whole school shares. The sign-in library takes that refusal for "no longer valid" and signs the
 * student out, also in the middle of a session. Told that the server is busy, it keeps the login and
 * tries again. Everything else passes through as it is.
 */
export const cloudFetch: typeof fetch = async (input, init) => {
  const answer = await fetch(input, init);
  if (answer.status !== 429) return answer;
  const address = input instanceof Request ? input.url : String(input);
  return address.includes("grant_type=refresh_token") ? new Response(answer.body, { status: 503, headers: answer.headers }) : answer;
};
