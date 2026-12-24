-- Photos of work on paper, for the teacher of a class.
--
-- A photo comes here only when the student sends it, one at a time, and only the teacher whose
-- class it was sent to can open it. It is kept in the database and not in a file store, so that it
-- is truly gone the moment the student takes it back, leaves the class or closes the account.
-- After sixty days nobody can open it any more, and it is deleted with the next visit to this part.
begin;

create table buddy_class.works (
  id uuid primary key default gen_random_uuid(),
  class uuid not null,
  student uuid not null,
  title text not null check (char_length(title) between 1 and 120),
  -- The small picture for the list and the one that opens from it. Always JPEG.
  thumb bytea not null check (octet_length(thumb) between 100 and 40000),
  image bytea not null check (octet_length(image) between 100 and 420000),
  sent_at timestamptz not null default now(),
  -- When the teacher first opened it.
  seen_at timestamptz,
  foreign key (class, student) references buddy_class.members (class, student) on delete cascade
);
-- A JPEG does not get smaller by being compressed again.
alter table buddy_class.works alter column image set storage external, alter column thumb set storage external;
create index works_class on buddy_class.works (class, sent_at desc);
create index works_student on buddy_class.works (student, sent_at desc);
create index works_sent on buddy_class.works (sent_at);

alter table buddy_class.works enable row level security;
revoke all on buddy_class.works from public, anon, authenticated;

/* The bytes behind the text, when they are a JPEG of a fair size; otherwise nothing. */
create function buddy_class.jpeg(p_text text, p_max integer) returns bytea
language plpgsql immutable
set search_path = pg_catalog, pg_temp as $$
declare made bytea;
begin
  if p_text is null or length(p_text) > p_max / 3 * 4 + 8 then return null; end if;
  begin
    made := decode(p_text, 'base64');
  exception when others then
    return null;
  end;
  if octet_length(made) not between 100 and p_max or substr(made, 1, 3) <> '\xffd8ff'::bytea then return null; end if;
  return made;
end $$;

create function buddy_class.base64(p_bytes bytea) returns text
language sql immutable
set search_path = pg_catalog, pg_temp as $$
  select translate(encode(p_bytes, 'base64'), E'\n', '');
$$;

/* What has run out, photos after 60 days and letters after 90: nobody can open them by then, and here they go for good. */
create function buddy_class.tidy() returns void
language sql volatile
set search_path = pg_catalog, buddy_class, pg_temp as $$
  delete from works where sent_at < now() - interval '60 days';
  delete from letters where sent_at < now() - interval '90 days';
$$;

/*
 * The whole project shares one small database (500 MB on the free plan), and photos may not fill it
 * up: 200 MB of them, or 320 MB on the disk while room that has become free waits to be used again.
 */
create function buddy_class.full_up() returns boolean
language sql stable
set search_path = pg_catalog, buddy_class, pg_temp as $$
  select coalesce(sum(octet_length(image) + octet_length(thumb)), 0) > 200 * 1024 * 1024
    or pg_total_relation_size('buddy_class.works'::regclass) > 320 * 1024 * 1024
  from works;
$$;

-- ---------------------------------------------------------------------------
-- Students

create function public.fb_work_send(p_class uuid, p_title text, p_image text, p_thumb text) returns uuid
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('student');
  v_image bytea := jpeg(p_image, 420000);
  v_thumb bytea := jpeg(p_thumb, 40000);
  made uuid;
begin
  if v_image is null or v_thumb is null then raise exception 'Ảnh này chưa gửi được. Em chụp lại nhé.'; end if;
  if not exists (select 1 from members m join classes c on c.id = m.class where m.class = p_class and m.student = uid and c.dropped_at is null) then
    raise exception 'Em không còn ở trong lớp này. Em tải lại trang nhé.';
  end if;
  perform tidy();
  if (select count(*) from works where student = uid and sent_at > now() - interval '1 day') >= 12 then
    raise exception 'Hôm nay em đã gửi 12 ảnh. Ngày mai gửi tiếp nhé.';
  end if;
  if (select count(*) from works where student = uid) >= 40 then
    raise exception 'Thầy cô đang giữ 40 ảnh của em. Em thu hồi bớt ảnh cũ rồi gửi tiếp nhé.';
  end if;
  if full_up() then
    raise exception 'Kho ảnh của trang đang đầy. Ảnh vẫn còn trên máy em, em gửi lại sau vài ngày nhé.';
  end if;
  insert into works (class, student, title, image, thumb)
  values (p_class, uid, coalesce(nullif(one_line(p_title, 120), ''), 'Bài làm'), v_image, v_thumb)
  returning id into made;
  return made;
end $$;

/* What the student has sent. The small picture comes along only for photos this device does not have itself. */
create function public.fb_works_mine(p_have uuid[] default '{}') returns jsonb
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('student');
begin
  perform tidy();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', w.id, 'class', c.id, 'name', c.name, 'teacher', teacher_name(c.teacher), 'title', w.title, 'at', w.sent_at,
      'seen', w.seen_at is not null,
      'thumb', case when w.id = any (coalesce(p_have, '{}')) then null else base64(w.thumb) end
    ) order by w.sent_at desc), '[]')
    from works w join classes c on c.id = w.class
    where w.student = uid and c.dropped_at is null and w.sent_at > now() - interval '60 days'
  );
end $$;

-- ---------------------------------------------------------------------------
-- Both sides

/* The photo itself, for the student it is from and the teacher it was sent to. The teacher's first look is noted. */
create function public.fb_work_open(p_work uuid) returns text
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('any');
  found_work record;
begin
  select w.id, w.student, w.image, w.seen_at, c.teacher into found_work
  from works w join classes c on c.id = w.class
  where w.id = p_work and (w.student = uid or c.teacher = uid) and c.dropped_at is null and w.sent_at > now() - interval '60 days';
  if found_work.id is null then raise exception 'Ảnh này không còn nữa.'; end if;
  if found_work.teacher = uid and found_work.seen_at is null then update works set seen_at = now() where id = p_work; end if;
  return base64(found_work.image);
end $$;

/* Taken back by the student, or taken down by the teacher. */
create function public.fb_work_remove(p_work uuid) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('any');
begin
  delete from works w using classes c where c.id = w.class and w.id = p_work and (w.student = uid or c.teacher = uid);
end $$;

-- ---------------------------------------------------------------------------
-- Teachers

/* The photos of one class, 24 at a time, the newest first; of one student when asked. */
create function public.fb_class_works(p_class uuid, p_student uuid default null, p_before timestamptz default null) returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('teacher');
begin
  if not exists (select 1 from classes where id = p_class and teacher = uid and dropped_at is null) then
    raise exception 'Chưa thấy lớp này. Thầy cô tải lại trang nhé.';
  end if;
  return (
    with fitting as (
      select w.id, w.student, w.title, w.sent_at, w.seen_at from works w
      where w.class = p_class and (p_student is null or w.student = p_student) and w.sent_at > now() - interval '60 days'
    ),
    shown as (
      select * from fitting where p_before is null or sent_at < p_before order by sent_at desc limit 24
    )
    select jsonb_build_object(
      'total', (select count(*) from fitting),
      'rows', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', s.id, 'student', s.student, 'name', student_name(s.student), 'title', s.title, 'at', s.sent_at, 'seen', s.seen_at is not null,
          'thumb', (select base64(w.thumb) from works w where w.id = s.id)
        ) order by s.sent_at desc), '[]') from shown s
      )
    )
  );
end $$;

/* As before, and for every class and student how many photos there are, and how many the teacher has not opened yet. */
create or replace function public.fb_my_classes() returns jsonb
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
  perform tidy();
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'key', c.key, 'name', c.name, 'code', c.code,
      'works', (select count(*) from works w where w.class = c.id and w.sent_at > now() - interval '60 days'),
      'fresh', (select count(*) from works w where w.class = c.id and w.sent_at > now() - interval '60 days' and w.seen_at is null),
      'students', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', m.student, 'name', student_name(m.student), 'username', split_part(u.email, '@', 1),
          'works', (select count(*) from works w where w.class = c.id and w.student = m.student and w.sent_at > now() - interval '60 days')
        ) order by m.joined_at), '[]')
        from members m join auth.users u on u.id = m.student where m.class = c.id
      )
    ) order by array_position(kept, c.key)), '[]')
    from classes c where c.teacher = uid and c.dropped_at is null
  );
end $$;

-- ---------------------------------------------------------------------------
-- Only somebody with a session may knock, and only at these doors

revoke all on function buddy_class.jpeg(text, integer), buddy_class.base64(bytea), buddy_class.tidy(), buddy_class.full_up() from public, anon, authenticated;
do $$
declare door text;
begin
  foreach door in array array[
    'fb_work_send(uuid,text,text,text)', 'fb_works_mine(uuid[])', 'fb_work_open(uuid)', 'fb_work_remove(uuid)',
    'fb_class_works(uuid,uuid,timestamptz)', 'fb_my_classes()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', door);
    execute format('grant execute on function public.%s to authenticated', door);
  end loop;
end $$;

commit;
