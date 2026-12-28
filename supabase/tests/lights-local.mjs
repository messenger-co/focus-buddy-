// Chỉ dùng PostgreSQL trong bộ nhớ. Không nhận URL cơ sở dữ liệu.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { PGlite } = await import(process.env.FOCUS_PGLITE_MODULE || "@electric-sql/pglite");
const db = new PGlite();
const q = (sql, args = []) => db.query(sql, args);
const one = async (sql, args = []) => Object.values((await q(sql, args)).rows[0])[0];
const id = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const [an, binh, hoa, lan] = [1, 2, 3, 4].map(id);
let checks = 0;
const eq = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
const deny = async (sql, args, says) => { await assert.rejects(q(sql, args), says); checks++; };
const root = () => db.exec("reset role");
const as = async (uid) => { await root(); await q("select set_config('request.jwt.claim.sub',$1,false)", [uid || ""]); await db.exec(uid ? "set role authenticated" : "set role anon"); };
/** Puts the start of a session back, as if the time had passed. */
const sat = async (uid, time) => { await root(); await q("update buddy_class.sitting set since = now() - $2::interval where student=$1", [uid, time]); await as(uid); };
const session = async (uid, time, whole = true) => { await as(uid); await q("select public.fb_sit()"); await sat(uid, time); return one("select public.fb_sit_end($1)", [whole]); };
const mine = () => one("select public.fb_lights_mine()");
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, email text, is_anonymous boolean, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated, anon;`);
  for (const file of ["202612240001_streaks_and_letters", "202612240002_class_works", "202612280001_class_lights"]) await db.exec(await readFile(new URL(`../migrations/${file}.sql`, import.meta.url), "utf8"));
  for (const [uid, login, name] of [[an, "an8a", "Minh An"], [binh, "binh8a", "Bình"]]) await q("insert into auth.users values($1,$2,false,$3)", [uid, `${login}@hocsinh.focus-buddy.invalid`, { student: { name } }]);
  for (const [uid, key] of [[hoa, "aaaaaaaa"], [lan, "bbbbbbbb"]]) await q("insert into auth.users values($1,$2,false,$3)", [uid, `${key}@truong.edu.vn`, { teacher: { name: "Hoa", classes: [{ id: key, name: "8A" }] } }]);
  await as(hoa);
  const [klass] = await one("select public.fb_my_classes()");
  await as(lan);
  const [other] = await one("select public.fb_my_classes()");

  // Nothing is reachable except through the functions, and not by a visitor.
  for (const table of ["sitting", "lights", "goals"]) { await as(an); await deny(`select * from buddy_class.${table}`, [], /permission denied/); }
  await deny("select buddy_class.picture_of($1)", [klass.id], /permission denied/);
  await as(null);
  await deny("select public.fb_sit()", [], /permission denied/);
  await deny("select public.fb_class_live($1)", [klass.id], /permission denied/);

  // Without a class a session lights nothing; in a class one light, and the class sees numbers only.
  eq(await session(an, "20 minutes"), 0);
  for (const uid of [an, binh]) { await as(uid); await q("select public.fb_class_join($1)", [klass.code]); }
  eq(await session(an, "20 minutes"), 1);
  eq(await mine(), [{ id: klass.id, name: "8A", target: 100, lit: 1, mine: 1, sitting: 0 }]);
  await as(binh);
  eq(await mine(), [{ id: klass.id, name: "8A", target: 100, lit: 1, mine: 0, sitting: 0 }]);

  // The clock here decides: too short, broken off, twice, or half a day late gives nothing.
  eq(await session(an, "19 minutes"), 0);
  eq(await session(an, "20 minutes", false), 0);
  eq(await session(an, "20 minutes", null), 0);
  eq(await one("select public.fb_sit_end(true)"), 0);
  eq(await session(an, "13 hours"), 0);
  eq(await session(an, "11 hours"), 1);
  eq((await mine())[0].lit, 2);

  // The teacher sees who sits now; whoever has been gone for long drops out.
  await as(binh); await q("select public.fb_sit()");
  await as(an);
  eq((await mine())[0].sitting, 1);
  await as(hoa);
  const live = await one("select public.fb_class_live($1)", [klass.id]);
  eq([live.target, live.lit, live.today, live.students, live.sitting.map((s) => s.name)], [100, 2, 2, 2, ["Bình"]]);
  await sat(binh, "26 minutes");
  await as(hoa);
  eq((await one("select public.fb_class_live($1)", [klass.id])).sitting, []);
  await as(lan);
  await deny("select public.fb_class_live($1)", [klass.id], /không còn trong danh sách/);
  await deny("select public.fb_goal_set($1,50,true)", [klass.id], /không còn trong danh sách/);
  await as(an);
  await deny("select public.fb_class_live($1)", [klass.id], /thầy cô/i);
  await deny("select public.fb_goal_set($1,50,true)", [klass.id], /thầy cô/i);
  await as(hoa);
  await deny("select public.fb_sit()", [], /học sinh/);

  // Another number keeps the lights, a new picture starts dark.
  for (const target of [9, 501, null]) await deny("select public.fb_goal_set($1,$2,false)", [klass.id, target], /10 đến 500/);
  await q("select public.fb_goal_set($1,60,false)", [klass.id]);
  eq((await one("select public.fb_class_live($1)", [klass.id])).lit, 2);
  await q("select public.fb_goal_set($1,60,true)", [klass.id]);
  const fresh = await one("select public.fb_class_live($1)", [klass.id]);
  eq([fresh.target, fresh.lit, fresh.today], [60, 0, 2]);
  await q("select public.fb_goal_set($1,80,false)", [klass.id]);
  eq((await one("select public.fb_class_live($1)", [klass.id])).lit, 0);
  eq(await session(an, "20 minutes"), 1);
  eq((await mine())[0], { id: klass.id, name: "8A", target: 80, lit: 1, mine: 1, sitting: 0 });

  // Whoever leaves takes no light along; a closed account leaves its lights without a name; a closed class loses all.
  await q("select public.fb_class_leave($1)", [klass.id]);
  eq(await mine(), []);
  eq(await session(an, "20 minutes"), 0);
  await as(hoa);
  eq((await one("select public.fb_class_live($1)", [klass.id])).lit, 1);
  await root();
  await q("delete from auth.users where id=$1", [an]);
  eq(await one("select count(*)::int from buddy_class.lights where student is null"), 3);
  await q("delete from auth.users where id=$1", [hoa]);
  eq(await one("select (select count(*) from buddy_class.lights)::int + (select count(*) from buddy_class.goals)::int"), 0);
  eq(typeof other.code, "string");
  console.log(`Đạt ${checks} kiểm tra bức tranh của lớp và màn hình trực tiếp trên PostgreSQL cục bộ.`);
} finally {
  await db.close();
}
