// Chỉ dùng PostgreSQL trong bộ nhớ. Không nhận URL cơ sở dữ liệu.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { PGlite } = await import(process.env.FOCUS_PGLITE_MODULE || "@electric-sql/pglite");
const db = new PGlite();
const q = (sql, args = []) => db.query(sql, args);
const one = async (sql, args = []) => Object.values((await q(sql, args)).rows[0])[0];
const [boss, an, binh, hoa] = [1, 2, 3, 4].map((n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`);
let checks = 0;
const eq = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
const deny = async (sql, args, says) => { await assert.rejects(q(sql, args), says); checks++; };
const root = () => db.exec("reset role");
const as = async (uid) => { await root(); await q("select set_config('request.jwt.claim.sub',$1,false)", [uid || ""]); await db.exec(uid ? "set role authenticated" : "set role anon"); };
const pulse = (visit, page = "/") => one("select public.fb_pulse($1,$2)", [visit, page]);
const online = async () => (await one("select public.fb_site_online()")).people;
const post = (id, author, body = "chào", room = "chung") => q("select public.fb_discussion_post($1,$2,$3,'Bạn','8A','fox',$4,null,$5)", [id, room, author, body, "t".repeat(40)]);
const feed = (author, since = null) => one("select public.fb_discussion_feed($1,$2)", [author, since]);
const MANAGERS = [["select public.fb_site_online()"], ["select public.fb_site_invite(null,'/','A')"], ["select public.fb_site_restart()"], ["select public.fb_discussion_call_end($1)", [an]], ["select public.fb_manage_classes()"], ["select public.fb_manage_class_add($1,$2)", [an, [an]]], ["select public.fb_manage_class_remove($1,$1)", [an]]];
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, email text, is_anonymous boolean, raw_user_meta_data jsonb, created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated, anon;`);
  for (const file of ["202612150001_discussion_history", "202612240001_streaks_and_letters", "202612240002_class_works", "202612280001_class_lights", "202701010001_discussion_manager", "202701020001_site_and_talk"]) await db.exec(await readFile(new URL(`../migrations/${file}.sql`, import.meta.url), "utf8"));
  for (const [uid, login, name] of [[boss, "quanly", "Quản Lý"], [an, "an8a", "Minh An"], [binh, "binh8a", "Bình"]]) await q("insert into auth.users values($1,$2,false,$3)", [uid, `${login}@hocsinh.focus-buddy.invalid`, { student: { name } }]);
  await q("insert into auth.users values($1,'hoa@truong.edu.vn',false,$2)", [hoa, { teacher: { name: "Cô Hoa", classes: [{ id: "aaaaaaaa", name: "8A" }] } }]);
  await q("insert into fb_discussion.managers values($1)", [boss]);
  await as(hoa); await one("select public.fb_my_classes()");

  // Nobody but a manager opens a manager's door, and no table can be read.
  for (const uid of [an, hoa, null]) { await as(uid); for (const [sql, args = []] of MANAGERS) await deny(sql, args, /managers only|permission denied/); }
  for (const table of ["fb_site.visits", "fb_site.state", "fb_site.notes", "fb_discussion.reactions"]) await deny(`select * from ${table}`, [], /permission denied/);

  // Everybody is counted, with no more of a page than its address.
  await as(null); const guest = await pulse("visit-guest", "/vu-an");
  eq([guest.manager, guest.call, guest.notes, typeof guest.restart], [false, null, [], "string"]);
  await pulse("visit-guest", "/Trang <b>");
  await deny("select public.fb_pulse('x','/')", [], /invalid visit/);
  await as(an); await pulse("visit-an", "/tap-trung-vang");
  await as(hoa); await pulse("visit-hoa", "/thay-co");
  await as(boss); eq((await pulse("visit-boss", "/quan-ly")).manager, true);
  eq((await online()).map((p) => [p.visit, p.role, p.name, p.username, p.page, p.me]), [["visit-guest", "guest", null, null, "/", false], ["visit-an", "student", "Minh An", "an8a", "/tap-trung-vang", false], ["visit-hoa", "teacher", "Cô Hoa", null, "/thay-co", false], ["visit-boss", "student", "Quản Lý", "quanly", "/quan-ly", true]]);
  await root(); await q("update fb_site.visits set seen = now() - interval '3 minutes' where visit = 'visit-hoa'");
  await as(boss); eq((await online()).length, 3);
  await root(); await q("update fb_site.visits set seen = now() - interval '11 minutes' where visit = 'visit-hoa'");
  await as(an); await pulse("visit-an"); await root(); eq(await one("select count(*)::int from fb_site.visits"), 3);

  // An invitation reaches who was asked, once, and nobody else can put it away.
  await as(boss);
  eq(await one("select public.fb_site_invite($1,'/thao-luan?phong=toan','Quản lý')", [["visit-an", "visit-nobody"]]), 1);
  await deny("select public.fb_site_invite(null,'https://x.vn','A')", [], /notes_path_check/);
  await as(null); eq((await pulse("visit-guest")).notes, []);
  await as(an); const [asked] = (await pulse("visit-an")).notes;
  eq([asked.kind, asked.path, asked.sender], ["invite", "/thao-luan?phong=toan", "Quản lý"]);
  await as(binh); await q("select public.fb_note_done($1,'visit-binh')", [asked.id]);
  await as(an); eq((await pulse("visit-an")).notes.length, 1);
  await q("select public.fb_note_done($1,'visit-an')", [asked.id]); eq((await pulse("visit-an")).notes, []);
  await as(boss); eq(await one("select public.fb_site_invite(null,'/vu-an','')"), 2);
  eq(await one("select public.fb_site_invite(null,'/thu-thach','')"), 2);
  await as(an); eq((await pulse("visit-an")).notes.map((n) => [n.path, n.sender]), [["/thu-thach", "Người quản lý"]]);

  // Start again: a new mark for everybody, not twice in a row.
  await as(boss); await q("select public.fb_site_restart()"); await deny("select public.fb_site_restart()", [], /đợi nửa phút/);
  await as(null); assert.notEqual((await pulse("visit-guest")).restart, guest.restart); checks++;

  // A word to everybody reaches every page, and can be taken back.
  await as(boss); await q("select public.fb_discussion_call('chung','Quản lý','Cả lớp chú ý')");
  await as(null); const { call } = await pulse("visit-guest"); eq(call.body, "Cả lớp chú ý");
  await as(boss); eq((await one("select public.fb_site_online()")).calls.length, 1); await q("select public.fb_discussion_call_end($1)", [call.id]);
  await as(null); eq((await pulse("visit-guest")).call, null);

  // Into a class: students only, once, and they are told.
  await as(boss); const { classes, students } = await one("select public.fb_manage_classes()");
  eq(classes.map((c) => [c.name, c.teacher]), [["8A", "Cô Hoa"]]);
  eq(students.map((s) => [s.username, s.classes]).sort(), [["an8a", []], ["binh8a", []], ["quanly", []]]);
  const add = (...who) => one("select public.fb_manage_class_add($1,$2)", [classes[0].id, who]);
  eq([await add(an, hoa, binh), await add(an)], [2, 0]);
  await deny("select public.fb_manage_class_add($1,$2)", [an, [an]], /Chưa thấy lớp/);
  eq((await online()).find((p) => p.visit === "visit-an").classes, ["8A"]);
  await as(an); const told = (await pulse("visit-an")).notes.find((n) => n.kind === "class"); eq([told.title, told.sender], ["8A", "Cô Hoa"]);
  eq((await one("select public.fb_student_day()")).classes.map((c) => c.name), ["8A"]);
  await as(hoa); eq((await one("select public.fb_my_classes()"))[0].students.map((s) => s.username), ["an8a", "binh8a"]);
  await as(boss); await q("select public.fb_manage_class_remove($1,$2)", [classes[0].id, binh]);
  await as(binh); eq((await pulse("visit-binh")).notes, []);

  // The common room, and messages that only the server can vouch for.
  await as(an); await post("msg-an-1", "visit-an1", "Chào cả lớp");
  await as(boss); await post("msg-boss-1", "visit-boss1", "Chào em");
  await as(an); const all = await feed("visit-an2");
  eq(all.messages.map((m) => [m.id, m.channelId, m.mine, m.manager, m.pinned]), [["msg-an-1", "chung", true, false, false], ["msg-boss-1", "chung", false, true, false]]);
  await as(null); eq((await feed("visit-guest")).messages.map((m) => m.mine), [false, false]);
  eq((await one("select public.fb_discussion_history()")).chung.length, 2);

  // Reactions are kept, one of a kind for each account, and show who pressed only to themselves.
  await q("select public.fb_discussion_react('msg-an-1','visit-guest','👍')");
  await as(binh); for (const visit of ["visit-b1", "visit-b2", "visit-b3"]) await q("select public.fb_discussion_react('msg-an-1',$1,'👍')", [visit]);
  const seen = (await feed("visit-b4")).messages[0].reactions["👍"];
  eq([seen.length, seen.filter((who) => who === "visit-b4").length], [2, 1]);
  assert.doesNotMatch(JSON.stringify(seen), /33333333|guest/); checks++;
  await deny("select public.fb_discussion_react('msg-an-1','visit-b1','💩')", [], /reactions_kind_check/);

  // Only what is new travels.
  await root(); await q("update fb_discussion.messages set changed_at = now() - interval '1 hour'");
  await as(binh); const { at } = await feed("visit-b1"); eq((await feed("visit-b1", at)).messages, []);
  await q("select public.fb_discussion_pin('msg-boss-1','visit-b1',true)");
  eq((await feed("visit-b1", at)).messages.map((m) => [m.id, m.pinned]), [["msg-boss-1", true]]);
  await root(); for (let i = 1; i <= 6; i++) await q("insert into fb_discussion.messages(id,channel_id,author_id,alias,class_name,buddy,body,delete_hash,pinned_at) values($1,'chung','visit-x','X','8A','fox','x',$2,now() - interval '1 day' - $3 * interval '1 hour')", [`msg-pin-${i}`, "0".repeat(64), i]);
  await as(binh); await q("select public.fb_discussion_pin('msg-an-1','visit-b1',true)");
  eq((await feed("visit-b1")).messages.filter((m) => m.pinned).length, 5);

  // Taken back from another device by the same account; the others hear of it. Not by anybody else.
  await as(binh); eq(await one("select public.fb_discussion_delete('msg-an-1','nope')"), false);
  await as(null); eq(await one("select public.fb_discussion_delete('msg-an-1','nope')"), false);
  await as(an); eq(await one("select public.fb_discussion_delete('msg-an-1','nope')"), true);
  eq((await feed("visit-an3", at)).removed, ["msg-an-1"]);

  // Whoever is out neither writes, reacts nor pins.
  await as(boss); await q("select public.fb_discussion_send_out('visit-an1','Bạn',1,false)");
  await root(); await q("update fb_discussion.outside set account = $1", [an]);
  await as(an); eq(typeof (await feed("visit-an9")).out.until, "string");
  eq((await feed("visit-an9")).messages, []);
  await deny("select public.fb_discussion_react('msg-boss-1','visit-an9','👍')", [], /out of the room/);
  await deny("select public.fb_discussion_pin('msg-boss-1','visit-an9',true)", [], /out of the room/);
  console.log(`Quản lý trang và phòng thảo luận mới: ${checks} kiểm tra đạt.`);
} finally { await db.close(); }
