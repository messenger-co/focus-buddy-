-- One picture for a class, lit by whole sessions of 20 minutes, and a live look at who is sitting now.
--
-- The clock of this server decides, not the one of the device: a session gives a light when at least
-- 19 and a half minutes lie between its start and its end here. A class sees numbers only, never who
-- has done how much; the teacher sees who is sitting at this moment, which nobody keeps.
begin;

create table buddy_class.sitting (
  student uuid primary key references auth.users (id) on delete cascade,
  since timestamptz not null default now()
);

create table buddy_class.lights (
  id bigint generated always as identity primary key,
  class uuid not null references buddy_class.classes (id) on delete cascade,
  -- A picture does not get darker when somebody leaves; it only forgets who it was.
  student uuid references auth.users (id) on delete set null,
  at timestamptz not null default now()
);
create index lights_class on buddy_class.lights (class, at);
create index lights_student on buddy_class.lights (student, at);

create table buddy_class.goals (
  class uuid primary key references buddy_class.classes (id) on delete cascade,
  target integer not null check (target between 10 and 500),
  since timestamptz not null default now()
);

alter table buddy_class.sitting enable row level security;
alter table buddy_class.lights enable row level security;
alter table buddy_class.goals enable row level security;
revoke all on buddy_class.sitting, buddy_class.lights, buddy_class.goals from public, anon, authenticated;

/* How far the picture of a class has come. Without a goal of its own it takes 100 sessions. */
create function buddy_class.picture_of(p_class uuid) returns table (target integer, since timestamptz, lit integer)
language sql stable
set search_path = pg_catalog, buddy_class, pg_temp as $$
  select coalesce(g.target, 100), coalesce(g.since, '-infinity'::timestamptz),
    (select count(*)::integer from lights l where l.class = p_class and l.at >= coalesce(g.since, '-infinity'::timestamptz))
  from (select 1) one left join goals g on g.class = p_class;
$$;

/* Sitting now: started within the last 25 minutes and not ended. Whoever lost the network drops out by themselves. */
create function buddy_class.sits(p_since timestamptz) returns boolean
language sql stable
set search_path = pg_catalog, pg_temp as $$
  select p_since > now() - interval '25 minutes';
$$;

-- ---------------------------------------------------------------------------
-- Students

/* A session of 20 minutes begins. */
create function public.fb_sit() returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('student');
begin
  insert into sitting (student) values (uid) on conflict (student) do update set since = now();
end $$;

/* It is over. A whole one lights one light in every class of the student; the number of lights comes back. */
create function public.fb_sit_end(p_whole boolean) returns integer
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  uid uuid := need('student');
  began timestamptz;
  given integer := 0;
begin
  delete from sitting where student = uid returning since into began;
  -- Half a day late still counts: a phone may have slept or lost its network.
  if began is null or p_whole is not true or now() - began not between interval '19 minutes 30 seconds' and interval '12 hours' then return 0; end if;
  insert into lights (class, student)
  select m.class, uid from members m join classes c on c.id = m.class where m.student = uid and c.dropped_at is null;
  get diagnostics given = row_count;
  delete from lights where at < now() - interval '400 days';
  return given;
end $$;

/* The pictures of the student's classes, and how many lights are theirs. */
create function public.fb_lights_mine() returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('student');
begin
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'name', c.name, 'target', p.target, 'lit', p.lit,
      'mine', (select count(*) from lights l where l.class = c.id and l.student = uid and l.at >= p.since),
      'sitting', (select count(*) from sitting s join members o on o.student = s.student where o.class = c.id and s.student <> uid and sits(s.since))
    ) order by m.joined_at), '[]')
    from members m join classes c on c.id = m.class cross join lateral picture_of(c.id) p
    where m.student = uid and c.dropped_at is null
  );
end $$;

-- ---------------------------------------------------------------------------
-- Teachers

create function buddy_class.own_class(p_class uuid) returns void
language plpgsql stable
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare uid uuid := need('teacher');
begin
  if not exists (select 1 from classes where id = p_class and teacher = uid and dropped_at is null) then
    raise exception 'Lớp này không còn trong danh sách của thầy cô. Thầy cô tải lại trang nhé.';
  end if;
end $$;

create function public.fb_class_live(p_class uuid) returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
begin
  perform own_class(p_class);
  return (
    select jsonb_build_object(
      'target', p.target, 'lit', p.lit,
      'today', (select count(*) from lights l where l.class = p_class and (l.at at time zone 'Asia/Ho_Chi_Minh')::date = today()),
      'students', (select count(*) from members m where m.class = p_class),
      'sitting', (
        select coalesce(jsonb_agg(jsonb_build_object('name', student_name(s.student), 'since', s.since) order by s.since), '[]')
        from sitting s join members m on m.student = s.student where m.class = p_class and sits(s.since)
      )
    )
    from picture_of(p_class) p
  );
end $$;

/* Another number of sessions for the picture, or a new and dark picture. */
create function public.fb_goal_set(p_class uuid, p_target integer, p_anew boolean) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
begin
  perform own_class(p_class);
  if p_target is null or p_target not between 10 and 500 then raise exception 'Mỗi bức tranh cần từ 10 đến 500 phiên.'; end if;
  insert into goals (class, target, since)
  values (p_class, p_target, case when p_anew then now() else '-infinity'::timestamptz end)
  on conflict (class) do update set target = excluded.target, since = case when p_anew then now() else goals.since end;
end $$;

-- ---------------------------------------------------------------------------
-- Only somebody with a session may knock, and only at these doors

revoke all on function buddy_class.picture_of(uuid), buddy_class.sits(timestamptz), buddy_class.own_class(uuid) from public, anon, authenticated;
do $$
declare door text;
begin
  foreach door in array array['fb_sit()', 'fb_sit_end(boolean)', 'fb_lights_mine()', 'fb_class_live(uuid)', 'fb_goal_set(uuid,integer,boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', door);
    execute format('grant execute on function public.%s to authenticated', door);
  end loop;
end $$;

commit;
