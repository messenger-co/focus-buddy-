// Chỉ dùng PostgreSQL trong bộ nhớ. Không nhận URL cơ sở dữ liệu.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const { PGlite } = await import(process.env.FOCUS_PGLITE_MODULE || "@electric-sql/pglite");
const db = new PGlite();
const q = (sql, args = []) => db.query(sql, args);
const one = async (sql, args = []) => Object.values((await q(sql, args)).rows[0])[0];
const id = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const [an, binh, chi, hoa, stranger, guest] = [1, 2, 3, 4, 5, 6].map(id);
let checks = 0;
const eq = (actual, expected) => { assert.deepEqual(actual, expected); checks++; };
const deny = async (sql, args, says) => { await assert.rejects(q(sql, args), says); checks++; };
const root = () => db.exec("reset role");
const as = async (uid) => { await root(); await q("select set_config('request.jwt.claim.sub',$1,false)", [uid || ""]); await db.exec(uid ? "set role authenticated" : "set role anon"); };
const day = () => one("select public.fb_student_day()");
const board = (klass = null) => one("select public.fb_board($1)", [klass]);
const ago = async (uid, n) => { await root(); await q("update buddy_class.streaks set last_day = buddy_class.today() - $2::integer where account=$1", [uid, n]); await as(uid); };
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, email text, is_anonymous boolean, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated, anon;`);
  await db.exec(await readFile(new URL("../migrations/202612240001_streaks_and_letters.sql", import.meta.url), "utf8"));
  const student = (uid, username, name) => q("insert into auth.users values($1,$2,false,$3)", [uid, `${username}@hocsinh.focus-buddy.invalid`, { student: { name } }]);
  await student(an, "an8a", "Minh An");
  await student(binh, "binh8a", "Bình");
  await student(chi, "chi9b", "");
  await q("insert into auth.users values($1,'hoa@truong.edu.vn',false,$2)", [hoa, { teacher: { name: "", classes: [{ id: "aaaaaaaa", name: "8A" }, { id: "bbbbbbbb", name: "9B" }, { id: "XX", name: "Sai" }, { id: "aaaaaaaa", name: "Trùng" }, null, "x"] } }]);
  await q("insert into auth.users values($1,'la@example.org',false,$2)", [stranger, { teacher: { name: "Người lạ", classes: [{ id: "cccccccc", name: "8A" }] } }]);
  await q("insert into auth.users values($1,null,true,'{}')", [guest]);

  // Nothing is reachable except through the functions, and not by a visitor or a guest.
  for (const table of ["streaks", "board", "classes", "members", "letters", "opened"]) {
    await as(an);
    await deny(`select * from buddy_class.${table}`, [], /permission denied/);
  }
  await deny("select buddy_class.student_name($1)", [binh], /permission denied/);
  await as(null);
  await deny("select public.fb_board()", [], /permission denied/);
  await as(guest);
  await deny("select public.fb_board()", [], /đăng nhập/);
  await deny("select public.fb_student_day()", [], /đăng nhập/);

  // A day counts once, the next day adds one, a missed day starts again.
  await as(an);
  eq(await day(), { days: 1, best: 1, fresh: true, board: null, classes: [], letters: [] });
  eq((await day()).fresh, false);
  await ago(an, 1);
  eq([(await day()).days, (await day()).days], [2, 2]);
  await ago(an, 1);
  eq((await day()).days, 3);
  await ago(an, 2);
  const again = await day();
  eq([again.days, again.best], [1, 3]);
  await as(hoa);
  await deny("select public.fb_student_day()", [], /học sinh/);

  // The board takes a full name and a class, and nothing else.
  await as(an);
  eq(await board(), { total: 0, rows: [], mine: null });
  for (const name of ["", "An", "An 123", "Nguyễn <b>An</b>", "A B", "x".repeat(60), "Nguyễn An_"]) await deny("select public.fb_board_join($1,'8A')", [name], /họ và tên thật/);
  for (const klass of ["", "A8", "5A", "10A", "8 A quá dài lắm", "8<a>"]) await deny("select public.fb_board_join('Nguyễn Minh An',$1)", [klass], /điền lớp/);
  await q("select public.fb_board_join('  Nguyễn   Minh An ','Lớp 8 a')");
  eq((await day()).board, { name: "Nguyễn Minh An", class: "8A" });
  await as(binh);
  await day(); await ago(binh, 1); await day();
  await q("select public.fb_board_join('Trần Bình','8a')");
  await as(chi);
  await day();
  await q("select public.fb_board_join('Lê Chi','9/2')");
  eq(await board(), {
    total: 3,
    mine: { place: 2, days: 1 },
    rows: [
      { me: false, days: 2, name: "Trần Bình", class: "8A", place: 1 },
      { me: true, days: 1, name: "Lê Chi", class: "9/2", place: 2 },
      { me: false, days: 1, name: "Nguyễn Minh An", class: "8A", place: 2 },
    ],
  });
  eq([(await board("lớp 8a")).total, (await board("8A")).mine], [2, null]);
  // A teacher reads the board and never stands on it.
  await as(hoa);
  eq((await board()).total, 3);
  await deny("select public.fb_board_join('Nguyễn Thị Hoa','8A')", [], /học sinh/);
  // Whoever stays away drops off, and whoever leaves is gone.
  await ago(binh, 2);
  await as(chi);
  eq((await board()).total, 2);
  await q("select public.fb_board_leave()");
  eq([(await board()).total, (await board()).mine, (await day()).board], [1, null, null]);

  // The codes follow the list of classes in the account.
  await as(hoa);
  const mine = () => one("select public.fb_my_classes()");
  const first = await mine();
  eq(first.map((c) => [c.key, c.name, c.students]), [["aaaaaaaa", "8A", []], ["bbbbbbbb", "9B", []]]);
  assert.match(first[0].code, /^[A-HJKMNP-Z2-9]{6}$/); checks++;
  eq((await mine()).map((c) => c.code), first.map((c) => c.code));
  await as(an);
  await deny("select public.fb_my_classes()", [], /thầy cô/);
  await deny("select public.fb_class_join('ZZZZZZ')", [], /mã này/);
  await deny("select public.fb_class_join(null)", [], /mã này/);
  eq(await one("select public.fb_class_join($1)", [` ${first[0].code.slice(0, 3).toLowerCase()}-${first[0].code.slice(3)} `]), { id: first[0].id, name: "8A", teacher: "" });
  await q("select public.fb_class_join($1)", [first[0].code]);
  await as(binh);
  await q("select public.fb_class_join($1)", [first[0].code]);
  await as(hoa);
  eq((await mine())[0].students.map((s) => [s.name, s.username]), [["Minh An", "an8a"], ["Bình", "binh8a"]]);

  // A letter needs a name under it, words in it and somebody to read it.
  const send = (klass, to, body) => one("select public.fb_letter_send($1,$2,$3)", [klass, to, body]);
  await deny("select public.fb_letter_send($1,null,'Chào các em')", [first[0].id], /họ và tên trước/);
  await root();
  await q("update auth.users set raw_user_meta_data = jsonb_set(raw_user_meta_data, '{teacher,name}', '\"Nguyễn Thị Hoa\"') where id=$1", [hoa]);
  await as(hoa);
  await deny("select public.fb_letter_send($1,null,E' \\n ')", [first[0].id], /vài dòng/);
  await deny("select public.fb_letter_send($1,null,$2)", [first[0].id, "x".repeat(1001)], /1\.000/);
  await deny("select public.fb_letter_send($1,null,'Chào')", [first[1].id], /mã lớp/);
  await deny("select public.fb_letter_send($1,$2,'Chào')", [first[0].id, chi], /không còn/);
  const all = await send(first[0].id, null, "Chào các em,\r\nmai nhớ mang vở\u202e.\n");
  const single = await send(first[0].id, an, "Em An làm tốt lắm.");
  // Nobody writes to a class that is not theirs, reads its list or takes its letters back.
  await as(stranger);
  await deny("select public.fb_letter_send($1,null,'Chào')", [first[0].id], /Chưa thấy lớp/);
  await q("select public.fb_letter_take_back($1)", [all]);
  await q("select public.fb_class_remove($1,$2)", [first[0].id, an]);
  eq(await one("select public.fb_letters_sent()"), []);

  await as(an);
  const inbox = (await day()).letters;
  eq(inbox.map((l) => [l.from, l.class, l.body, l.mine]), [["Nguyễn Thị Hoa", "8A", "Chào các em,\nmai nhớ mang vở.", false], ["Nguyễn Thị Hoa", "8A", "Em An làm tốt lắm.", true]]);
  eq((await day()).classes, [{ id: first[0].id, name: "8A", teacher: "Nguyễn Thị Hoa" }]);
  await q("select public.fb_letter_open($1)", [all]);
  eq((await day()).letters.map((l) => l.id), [single]);
  eq((await one("select public.fb_letters_mine()")).map((l) => l.id), [single, all]);
  // A letter for one student stays with that student.
  await as(binh);
  eq((await day()).letters.map((l) => l.id), [all]);
  await q("select public.fb_letter_open($1)", [single]);
  await as(chi);
  await q("select public.fb_letter_open($1)", [all]);
  eq(await one("select public.fb_letters_mine()"), []);
  await as(hoa);
  eq((await one("select public.fb_letters_sent()")).map((l) => [l.class, l.to, l.opened, l.readers]), [["8A", "Minh An", 0, 1], ["8A", null, 1, 2]]);

  // Older letters are not for whoever joins later.
  await as(chi);
  await q("select public.fb_class_join($1)", [first[0].code]);
  eq((await day()).letters, []);
  // Leaving, being taken off the list and taking a letter back all end it at once.
  await q("select public.fb_class_leave($1)", [first[0].id]);
  eq((await day()).classes, []);
  await as(hoa);
  await q("select public.fb_class_remove($1,$2)", [first[0].id, binh]);
  await q("select public.fb_letter_take_back($1)", [single]);
  await as(binh);
  eq([(await day()).classes, (await day()).letters], [[], []]);
  await as(an);
  eq((await day()).letters, []);
  // A class that leaves the account closes its code; put back, it is the same class.
  const list = async (classes) => { await root(); await q("update auth.users set raw_user_meta_data = jsonb_set(raw_user_meta_data, '{teacher,classes}', $2) where id=$1", [hoa, classes]); await as(hoa); };
  await list([{ id: "bbbbbbbb", name: "9C" }]);
  eq((await mine()).map((c) => [c.name, c.code]), [["9C", first[1].code]]);
  await as(an);
  eq([(await day()).classes, await one("select public.fb_letters_mine()")].map((x) => x.length), [0, 1]);
  await as(binh);
  await deny("select public.fb_class_join($1)", [first[0].code], /mã này/);
  await list([{ id: "aaaaaaaa", name: "8A" }]);
  eq((await mine()).map((c) => [c.code, c.students.length]), [[first[0].code, 1]]);
  // No more than 40 letters in a day.
  await root();
  await q("insert into buddy_class.letters(class,sender,body) select $1,'Hoa','x' from generate_series(1,39)", [first[0].id]);
  await as(hoa);
  await deny("select public.fb_letter_send($1,null,'Chào')", [first[0].id], /40 thư/);
  // An account that goes takes everything of its own along.
  await root();
  await q("delete from auth.users where id=$1", [hoa]);
  eq(await one("select (select count(*) from buddy_class.classes)::int + (select count(*) from buddy_class.letters)::int + (select count(*) from buddy_class.members)::int"), 0);
  await q("delete from auth.users where id=$1", [an]);
  eq(await one("select count(*)::int from buddy_class.board"), 1);
  console.log(`Đạt ${checks} kiểm tra chuỗi ngày, bảng xếp hạng và thư thầy cô trên PostgreSQL cục bộ.`);
} finally {
  await db.close();
}
