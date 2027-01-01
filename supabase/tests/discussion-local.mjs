// Chỉ dùng PostgreSQL trong bộ nhớ. Không nhận URL cơ sở dữ liệu.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { PGlite } = await import(process.env.FOCUS_PGLITE_MODULE || "@electric-sql/pglite");
const db = new PGlite();
const q = (sql, args = []) => db.query(sql, args);
const one = async (sql, args = []) => Object.values((await q(sql, args)).rows[0])[0];
const [boss, an, binh] = [1, 2, 3].map((n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`);
let checks = 0;
const eq = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
const deny = async (sql, args, says) => { await assert.rejects(q(sql, args), says); checks++; };
const as = async (uid) => { await db.exec("reset role"); await q("select set_config('request.jwt.claim.sub',$1,false)", [uid || ""]); await db.exec(uid ? "set role authenticated" : "set role anon"); };
const post = (id, author, body = "chào") => ["select public.fb_discussion_post($1,'toan',$2,'Bạn','8A','fox',$3,null,$4)", [id, author, body, "t".repeat(40)]];
const room = (author = "visit-000") => one("select public.fb_discussion_room($1)", [author]);
const saved = async () => ((await one("select public.fb_discussion_history()")).toan ?? []).map((m) => m.id);
const out = (author, hours = 1, wipe = false) => ["select public.fb_discussion_send_out($1,'Bạn',$2,$3)", [author, hours, wipe]];
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated, anon;`);
  for (const uid of [boss, an, binh]) await q("insert into auth.users values($1)", [uid]);
  for (const file of ["202612150001_discussion_history", "202701010001_discussion_manager"]) await db.exec(await readFile(new URL(`../migrations/${file}.sql`, import.meta.url), "utf8"));
  await q("insert into fb_discussion.managers values($1)", [boss]);

  // Students and visitors have no power, and see no more than they need.
  for (const uid of [an, null]) {
    await as(uid);
    for (const [sql, args] of [out("visit-bbb"), ["select public.fb_discussion_remove('msg-0001')", []], ["select public.fb_discussion_let_in('visit-bbb')", []], ["select public.fb_discussion_call('toan','A','b')", []]]) await deny(sql, args, /managers only|permission denied/);
    for (const table of ["managers", "outside", "removed", "calls", "messages"]) await deny(`select * from fb_discussion.${table}`, [], /permission denied/);
    eq(await room(), { manager: false, out: null, outside: [], removed: [], call: null, people: [] });
  }
  await deny("insert into fb_discussion.managers values($1)", [an], /permission denied/);

  // Any message goes, and does not come back.
  await as(an); await q(...post("msg-an-1", "visit-an1"));
  await as(binh); await q(...post("msg-binh-1", "visit-binh1")); await q(...post("msg-binh-2", "visit-binh1"));
  await as(boss); await q(...post("msg-boss-1", "visit-boss1"));
  eq((await room("visit-boss1")).manager, true);
  await q("select public.fb_discussion_remove('msg-an-1')");
  await q("select public.fb_discussion_remove('msg-never-saved')");
  await as(an); await q(...post("msg-an-1", "visit-an1"));
  eq(await saved(), ["msg-binh-1", "msg-binh-2", "msg-boss-1"]);
  eq((await room()).removed.sort(), ["msg-an-1", "msg-never-saved"]);

  // Sent out: by the account, so a new visit does not help; others are not touched.
  await as(boss);
  await deny(...out("visit-boss1"), /a manager stays/);
  await deny(...out("visit-binh1", 0), /invalid time/);
  await q(...out("visit-binh1", 1, true));
  eq(await saved(), ["msg-boss-1"]);
  eq((await room("visit-boss1")).people.map((p) => p.author), ["visit-binh1"]);
  await as(binh);
  eq(typeof (await room("visit-binh2")).out.until, "string");
  eq((await room("visit-binh2")).people, []);
  await deny(...post("msg-binh-3", "visit-binh2"), /out of the room/);
  await as(an); eq((await room("visit-an1")).out, null); await q(...post("msg-an-2", "visit-an1"));

  // Time is up, or the manager lets them in.
  await db.exec("reset role"); await q("update fb_discussion.outside set until = now() - interval '1 second'");
  await as(binh); eq((await room("visit-binh3")).out, null); await q(...post("msg-binh-4", "visit-binh3"));
  await as(boss); await q(...out("visit-binh3", null));
  await as(binh); eq((await room("visit-binh9")).out, { until: null });
  await as(boss); await q("select public.fb_discussion_let_in('visit-binh3')");
  await as(binh); eq((await room("visit-binh9")).out, null);

  // Somebody who has only looked in so far: the account is learnt at the next look.
  await as(boss); await q(...out("visit-quiet", null));
  await as(an); eq((await room("visit-quiet")).out, { until: null });
  eq((await room("visit-later")).out, { until: null });
  // A manager never locks themselves out with a borrowed id.
  await as(boss); eq((await room("visit-quiet")).out, null);

  // One word to everybody, not two at once.
  await q("select public.fb_discussion_call('toan','Quản lý','  Cả lớp vào học nhé  ')");
  await deny("select public.fb_discussion_call('toan','Quản lý','nữa')", [], /called just now/);
  await as(null); eq((await room()).call.body, "Cả lớp vào học nhé");
  await db.exec("reset role"); await q("update fb_discussion.calls set at = now() - interval '25 hours'");
  eq((await room()).call, null);
  console.log(`Quản lý phòng thảo luận: ${checks} kiểm tra đạt.`);
} finally { await db.close(); }
