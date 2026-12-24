-- The board of login streaks, and letters from teachers to their classes.
--
-- Everything lies in a schema of its own that the web API does not show. The app reaches it only
-- through the functions at the end, and each of them first asks who is calling:
--   a student is an account whose address ends in the made-up domain of src/account/student.ts,
--   a teacher is any other account with an address, and guests of the discussion room are nobody.
-- Anyone can make a teacher's account, so being one opens nothing: a teacher reaches only the
-- students who typed the code of the class.
begin;

create schema if not exists buddy_class;
revoke all on schema buddy_class from public, anon, authenticated;

create table buddy_class.streaks (
  account uuid primary key references auth.users (id) on delete cascade,
  days integer not null default 1 check (days > 0),
  best integer not null default 1 check (best > 0),
  last_day date not null
);

-- Only students who chose to be on the board, with the name and class they typed for it.
create table buddy_class.board (
  account uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 4 and 50),
  class text not null check (char_length(class) between 1 and 8),
  joined_at timestamptz not null default now()
);

create table buddy_class.classes (
  id uuid primary key default gen_random_uuid(),
  teacher uuid not null references auth.users (id) on delete cascade,
  -- The name of the class inside the teacher's account.
  key text not null check (key ~ '^[a-z0-9]{8}$'),
  name text not null check (char_length(name) between 1 and 20),
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  dropped_at timestamptz,
  unique (teacher, key)
);

create table buddy_class.members (
  class uuid not null references buddy_class.classes (id) on delete cascade,
  student uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class, student)
);
create index members_student on buddy_class.members (student);

create table buddy_class.letters (
  id uuid primary key default gen_random_uuid(),
  class uuid not null references buddy_class.classes (id) on delete cascade,
  -- Empty: the letter is for the whole class.
  student uuid references auth.users (id) on delete cascade,
  sender text not null check (char_length(sender) between 1 and 60),
  body text not null check (char_length(body) between 1 and 1000),
  sent_at timestamptz not null default now()
);
create index letters_class on buddy_class.letters (class, sent_at desc);
create index letters_student on buddy_class.letters (student);

create table buddy_class.opened (
  letter uuid not null references buddy_class.letters (id) on delete cascade,
  student uuid not null references auth.users (id) on delete cascade,
  opened_at timestamptz not null default now(),
  primary key (letter, student)
);
create index opened_student on buddy_class.opened (student);

alter table buddy_class.streaks enable row level security;
alter table buddy_class.board enable row level security;
alter table buddy_class.classes enable row level security;
alter table buddy_class.members enable row level security;
alter table buddy_class.letters enable row level security;
alter table buddy_class.opened enable row level security;
revoke all on all tables in schema buddy_class from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Who is calling

create function buddy_class.role_of(p_account uuid) returns text
language sql stable security definer
set search_path = pg_catalog, pg_temp as $$
  select case
    when coalesce(u.is_anonymous, false) or coalesce(u.email, '') = '' then null
    when lower(u.email) like '%@hocsinh.focus-buddy.invalid' then 'student'
    else 'teacher'
  end
  from auth.users u where u.id = p_account;
$$;

create function buddy_class.need(p_role text) returns uuid
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := auth.uid();
  own text := role_of(uid);
begin
  if own is null then raise exception 'Bạn cần đăng nhập để dùng phần này.'; end if;
  if p_role = 'student' and own <> 'student' then raise exception 'Phần này dành cho tài khoản học sinh.'; end if;
  if p_role = 'teacher' and own <> 'teacher' then raise exception 'Phần này dành cho tài khoản thầy cô.'; end if;
  return uid;
end $$;

create function buddy_class.today() returns date
language sql stable
set search_path = pg_catalog, pg_temp as $$
  select (now() at time zone 'Asia/Ho_Chi_Minh')::date;
$$;

/* One line of text without control characters, no longer than it may be. */
create function buddy_class.one_line(p_text text, p_max integer) returns text
language sql immutable
set search_path = pg_catalog, pg_temp as $$
  select btrim(left(btrim(regexp_replace(normalize(coalesce(p_text, ''), NFC), '[[:cntrl:][:space:]]+', ' ', 'g')), p_max));
$$;

create function buddy_class.teacher_name(p_account uuid) returns text
language sql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
  select one_line(u.raw_user_meta_data #>> '{teacher,name}', 60) from auth.users u where u.id = p_account;
$$;

create function buddy_class.student_name(p_account uuid) returns text
language sql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
  select coalesce(nullif(one_line(u.raw_user_meta_data #>> '{student,name}', 40), ''), split_part(u.email, '@', 1))
  from auth.users u where u.id = p_account;
$$;

-- "lớp 8 a1" and "8A1" are the same class.
create function buddy_class.class_label(p_text text) returns text
language sql immutable
set search_path = pg_catalog, buddy_class, pg_temp as $$
  select upper(regexp_replace(regexp_replace(one_line(p_text, 24), '^l(ớp|op)\s*', '', 'i'), '\s+', '', 'g'));
$$;

-- ---------------------------------------------------------------------------
-- Students: the day, the board

/* Counts today, once, and hands over what the student's screen needs: the streak, their place on the board, their classes, and the letters not opened yet. */
create function public.fb_student_day() returns jsonb
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('student');
  now_day date := today();
  counted integer;
begin
  insert into streaks as s (account, last_day) values (uid, now_day)
  on conflict (account) do update set
    days = case when s.last_day = now_day - 1 then s.days + 1 else 1 end,
    best = greatest(s.best, case when s.last_day = now_day - 1 then s.days + 1 else 1 end),
    last_day = now_day
  where s.last_day < now_day;
  get diagnostics counted = row_count;
  return jsonb_build_object(
    'days', (select days from streaks where account = uid),
    'best', (select best from streaks where account = uid),
    'fresh', counted > 0,
    'board', (select jsonb_build_object('name', full_name, 'class', class) from board where account = uid),
    'classes', (
      select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'teacher', teacher_name(c.teacher)) order by m.joined_at), '[]')
      from members m join classes c on c.id = m.class
      where m.student = uid and c.dropped_at is null
    ),
    'letters', (
      select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'from', l.sender, 'class', c.name, 'body', l.body, 'at', l.sent_at, 'mine', l.student is not null) order by l.sent_at), '[]')
      from members m
      join classes c on c.id = m.class
      join letters l on l.class = c.id and l.sent_at >= m.joined_at and (l.student is null or l.student = uid)
      where m.student = uid and l.sent_at > now() - interval '90 days'
        and not exists (select 1 from opened o where o.letter = l.id and o.student = uid)
    )
  );
end $$;

/* A streak lives on through today: whoever was last here before yesterday has none, and stands on the board again when they come back. */
create function public.fb_board(p_class text default null) returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('any');
  wanted text := nullif(class_label(p_class), '');
begin
  return (
    with standing as (
      select b.account, b.full_name, b.class, s.days, rank() over (order by s.days desc) as place
      from board b join streaks s on s.account = b.account
      where s.last_day >= today() - 1 and (wanted is null or b.class = wanted)
    ),
    shown as (
      select * from standing order by place, full_name limit 100
    )
    select jsonb_build_object(
      'total', (select count(*) from standing),
      'rows', (
        select coalesce(jsonb_agg(jsonb_build_object('place', place, 'name', full_name, 'class', class, 'days', days, 'me', account = uid) order by place, full_name), '[]')
        from shown
      ),
      'mine', (select jsonb_build_object('place', place, 'days', days) from standing where account = uid)
    )
  );
end $$;

create function public.fb_board_join(p_name text, p_class text) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('student');
  v_name text := one_line(p_name, 60);
  v_class text := class_label(p_class);
begin
  if v_name !~ '^\S{1,20}(\s\S{1,20}){1,6}$' or char_length(v_name) not between 4 and 50
    or v_name ~ '[0-9<>@#$%^&*()_+=|\\/:;"!?~`,{}]' or v_name ~ '[][]' then
    raise exception 'Em điền đủ họ và tên thật nhé, ví dụ Nguyễn Minh Anh.';
  end if;
  if v_class !~ '^[6-9][A-ZĐ0-9./-]{0,7}$' then
    raise exception 'Em điền lớp như ở trường nhé, ví dụ 8A.';
  end if;
  insert into board (account, full_name, class) values (uid, v_name, v_class)
  on conflict (account) do update set full_name = excluded.full_name, class = excluded.class;
end $$;

create function public.fb_board_leave() returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
begin
  delete from board where account = need('student');
end $$;

-- ---------------------------------------------------------------------------
-- Students: the class of a teacher, and the letters that come from it

create function public.fb_class_join(p_code text) returns jsonb
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('student');
  found_class classes;
begin
  select * into found_class from classes
  where code = upper(regexp_replace(coalesce(p_code, ''), '[^[:alnum:]]', '', 'g')) and dropped_at is null;
  if found_class.id is null then raise exception 'Chưa có lớp nào dùng mã này. Em xem lại mã nhé.'; end if;
  if not exists (select 1 from members where class = found_class.id and student = uid) then
    if (select count(*) from members m join classes c on c.id = m.class where m.student = uid and c.dropped_at is null) >= 8 then
      raise exception 'Em đang ở 8 lớp rồi. Em rời một lớp trước nhé.';
    end if;
    if (select count(*) from members where class = found_class.id) >= 100 then
      raise exception 'Lớp này đã đủ người. Em báo thầy cô nhé.';
    end if;
    insert into members (class, student) values (found_class.id, uid) on conflict do nothing;
  end if;
  return jsonb_build_object('id', found_class.id, 'name', found_class.name, 'teacher', teacher_name(found_class.teacher));
end $$;

create function public.fb_class_leave(p_class uuid) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
begin
  delete from members where class = p_class and student = need('student');
end $$;

create function public.fb_letters_mine() returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('student');
begin
  return (
    select coalesce(jsonb_agg(to_jsonb(r) order by r.at desc), '[]')
    from (
      select l.id, l.sender as "from", c.name as class, l.body, l.sent_at as at, l.student is not null as mine
      from members m
      join classes c on c.id = m.class
      join letters l on l.class = c.id and l.sent_at >= m.joined_at and (l.student is null or l.student = uid)
      where m.student = uid and l.sent_at > now() - interval '90 days'
      order by l.sent_at desc limit 50
    ) r
  );
end $$;

create function public.fb_letter_open(p_letter uuid) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('student');
begin
  insert into opened (letter, student)
  select l.id, uid from letters l join members m on m.class = l.class and m.student = uid
  where l.id = p_letter and (l.student is null or l.student = uid)
  on conflict do nothing;
end $$;

-- ---------------------------------------------------------------------------
-- Teachers

/* Six signs that cannot be mistaken for each other when they are read from a blackboard. */
create function buddy_class.new_code() returns text
language plpgsql volatile
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  signs constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  bytes bytea;
  made text;
begin
  loop
    bytes := uuid_send(gen_random_uuid());
    made := '';
    for i in 0..5 loop made := made || substr(signs, get_byte(bytes, i) % 31 + 1, 1); end loop;
    exit when not exists (select 1 from classes where code = made);
  end loop;
  return made;
end $$;

/*
 * The classes of the teacher with their codes. The list of classes is the one in the account; this
 * brings the codes in line with it. A class that left the list closes, and is thrown away a month later.
 */
create function public.fb_my_classes() returns jsonb
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('teacher');
  listed jsonb := (select raw_user_meta_data #> '{teacher,classes}' from auth.users where id = uid);
  one jsonb;
  v_key text;
  v_name text;
  kept text[] := '{}';
begin
  if jsonb_typeof(listed) is distinct from 'array' then listed := '[]'; end if;
  for one in select value from jsonb_array_elements(listed) limit 12 loop
    v_key := one ->> 'id';
    v_name := one_line(one ->> 'name', 20);
    continue when v_key is null or v_key !~ '^[a-z0-9]{8}$' or v_name = '' or v_key = any (kept);
    kept := kept || v_key;
    update classes set name = v_name, dropped_at = null
    where teacher = uid and key = v_key and (name <> v_name or dropped_at is not null);
    if not exists (select 1 from classes where teacher = uid and key = v_key) then
      insert into classes (teacher, key, name, code) values (uid, v_key, v_name, new_code()) on conflict do nothing;
    end if;
  end loop;
  update classes set dropped_at = now() where teacher = uid and dropped_at is null and not key = any (kept);
  delete from classes where teacher = uid and dropped_at < now() - interval '30 days';
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'key', c.key, 'name', c.name, 'code', c.code,
      'students', (
        select coalesce(jsonb_agg(jsonb_build_object('id', m.student, 'name', student_name(m.student), 'username', split_part(u.email, '@', 1)) order by m.joined_at), '[]')
        from members m join auth.users u on u.id = m.student where m.class = c.id
      )
    ) order by array_position(kept, c.key)), '[]')
    from classes c where c.teacher = uid and c.dropped_at is null
  );
end $$;

create function public.fb_class_remove(p_class uuid, p_student uuid) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('teacher');
begin
  delete from members m using classes c
  where c.id = m.class and c.teacher = uid and m.class = p_class and m.student = p_student;
end $$;

create function public.fb_letter_send(p_class uuid, p_student uuid, p_body text) returns uuid
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('teacher');
  v_sender text := teacher_name(uid);
  v_body text := btrim(regexp_replace(normalize(coalesce(p_body, ''), NFC), E'[\\x01-\\x08\\x0B-\\x1F\\x7F\\u200B-\\u200F\\u202A-\\u202E\\u2066-\\u2069]', '', 'g'), E' \n');
  made uuid;
begin
  if v_sender = '' then raise exception 'Thầy cô điền họ và tên trước: thư luôn có tên người gửi.'; end if;
  if v_body = '' then raise exception 'Thầy cô viết vài dòng trước khi gửi nhé.'; end if;
  if char_length(v_body) > 1000 then raise exception 'Thư dài quá 1.000 ký tự. Thầy cô rút ngắn lại nhé.'; end if;
  if not exists (select 1 from classes where id = p_class and teacher = uid and dropped_at is null) then
    raise exception 'Chưa thấy lớp này. Thầy cô tải lại trang nhé.';
  end if;
  if p_student is null and not exists (select 1 from members where class = p_class) then
    raise exception 'Chưa có học sinh nào vào lớp này. Thầy cô đưa mã lớp cho các em trước nhé.';
  end if;
  if p_student is not null and not exists (select 1 from members where class = p_class and student = p_student) then
    raise exception 'Học sinh này không còn ở trong lớp.';
  end if;
  if (select count(*) from letters l join classes c on c.id = l.class where c.teacher = uid and l.sent_at > now() - interval '1 day') >= 40 then
    raise exception 'Hôm nay thầy cô đã gửi 40 thư. Ngày mai gửi tiếp nhé.';
  end if;
  delete from letters l using classes c where c.id = l.class and c.teacher = uid and l.sent_at < now() - interval '90 days';
  insert into letters (class, student, sender, body) values (p_class, p_student, v_sender, v_body) returning id into made;
  return made;
end $$;

create function public.fb_letters_sent() returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('teacher');
begin
  return (
    select coalesce(jsonb_agg(to_jsonb(r) order by r.at desc), '[]')
    from (
      select l.id, c.name as class, case when l.student is not null then student_name(l.student) end as "to", l.body, l.sent_at as at,
        (select count(*) from opened o where o.letter = l.id) as opened,
        case when l.student is not null then 1 else (select count(*) from members m where m.class = l.class and m.joined_at <= l.sent_at) end as readers
      from letters l join classes c on c.id = l.class
      where c.teacher = uid and c.dropped_at is null and l.sent_at > now() - interval '90 days'
      order by l.sent_at desc limit 30
    ) r
  );
end $$;

create function public.fb_letter_take_back(p_letter uuid) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('teacher');
begin
  delete from letters l using classes c where c.id = l.class and c.teacher = uid and l.id = p_letter;
end $$;

-- ---------------------------------------------------------------------------
-- Only somebody with a session may knock, and only at these doors

revoke all on all functions in schema buddy_class from public, anon, authenticated;
do $$
declare door text;
begin
  foreach door in array array[
    'fb_student_day()', 'fb_board(text)', 'fb_board_join(text,text)', 'fb_board_leave()',
    'fb_class_join(text)', 'fb_class_leave(uuid)', 'fb_letters_mine()', 'fb_letter_open(uuid)',
    'fb_my_classes()', 'fb_class_remove(uuid,uuid)', 'fb_letter_send(uuid,uuid,text)',
    'fb_letters_sent()', 'fb_letter_take_back(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', door);
    execute format('grant execute on function public.%s to authenticated', door);
  end loop;
end $$;

commit;
