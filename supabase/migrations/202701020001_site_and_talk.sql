-- Two things that lean on the managers of 202701010001_discussion_manager.sql.
--
-- 1. The whole site (schema fb_site). Every open page says now and then where it is (fb_pulse) and
--    hears what there is for it: a word to everybody, an invitation, a class it was added to, and
--    whether it should load again. Managers see who is there, invite them, and put students into classes.
--    Where somebody was is forgotten ten minutes after they have gone.
-- 2. The discussion room. Messages are only ever read from here: a browser that tells the others of a
--    message says no more than "look again" (fb_discussion_feed). Reactions and pins are kept.
begin;

-- ---------------------------------------------------------------------------
-- 1. The whole site

create schema if not exists fb_site;
revoke all on schema fb_site from public, anon, authenticated;

create table fb_site.visits (
  visit text primary key check (visit ~ '^[A-Za-z0-9_-]{6,80}$'),
  account uuid references auth.users (id) on delete cascade,
  page text not null default '/' check (char_length(page) <= 60),
  since timestamptz not null default now(),
  seen timestamptz not null default now()
);
create index visits_seen on fb_site.visits (seen);

-- A new mark here makes every open page load again.
create table fb_site.state (
  one boolean primary key default true check (one),
  restart uuid not null default gen_random_uuid(),
  restarted_at timestamptz
);
insert into fb_site.state default values;

-- What waits for one visit (an invitation) or for one account (a class).
create table fb_site.notes (
  id uuid primary key default gen_random_uuid(),
  visit text references fb_site.visits (visit) on delete cascade,
  account uuid references auth.users (id) on delete cascade,
  kind text not null check (kind in ('invite', 'class')),
  path text check (path ~ '^/[a-z0-9/-]{0,50}(\?[a-z]{1,10}=[a-z0-9-]{1,30})?$'),
  title text check (char_length(title) <= 40),
  sender text not null check (char_length(sender) between 1 and 60),
  at timestamptz not null default now(),
  done_at timestamptz,
  check (visit is not null or account is not null)
);
create index notes_visit on fb_site.notes (visit);
create index notes_account on fb_site.notes (account);

alter table fb_site.visits enable row level security;
alter table fb_site.state enable row level security;
alter table fb_site.notes enable row level security;
revoke all on all tables in schema fb_site from public, anon, authenticated;

create function public.fb_pulse(p_visit text, p_page text) returns jsonb
language plpgsql volatile security definer
set search_path = pg_catalog, fb_site, pg_temp as $$
declare
  me uuid := auth.uid();
  v_page text := case when p_page ~ '^/[a-z0-9/-]{0,58}$' then p_page else '/' end;
begin
  if p_visit is null or p_visit !~ '^[A-Za-z0-9_-]{6,80}$' then raise exception 'invalid visit'; end if;
  delete from visits where seen < now() - interval '10 minutes';
  if (select count(*) from visits) < 3000 or exists (select 1 from visits where visit = p_visit) then
    insert into visits as v (visit, account, page) values (p_visit, me, v_page)
    on conflict (visit) do update set account = me, page = excluded.page, seen = now(),
      since = case when v.account is distinct from me then now() else v.since end;
  end if;
  return jsonb_build_object(
    'manager', fb_discussion.manages(me),
    'restart', (select restart from state),
    'call', (select jsonb_build_object('id', id, 'alias', alias, 'body', body, 'at', at)
             from fb_discussion.calls where at > now() - interval '24 hours' order by at desc limit 1),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'path', path, 'title', title, 'sender', sender, 'at', at) order by at), '[]')
              from notes
              where done_at is null and (visit = p_visit or account = me)
                and at > now() - case kind when 'invite' then interval '1 hour' else interval '14 days' end)
  );
end $$;

create function public.fb_note_done(p_note uuid, p_visit text) returns void
language sql volatile security definer
set search_path = pg_catalog, fb_site, pg_temp as $$
  update notes set done_at = now() where id = p_note and (visit = p_visit or account = auth.uid());
$$;

-- Who has been heard of in the last two and a half minutes, and the latest words to everybody.
create function public.fb_site_online() returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, fb_site, pg_temp as $$
begin
  perform fb_discussion.need_manager();
  return jsonb_build_object(
    'people', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'visit', v.visit, 'account', v.account, 'role', coalesce(r.role, 'guest'),
        'name', case r.role when 'student' then buddy_class.student_name(v.account) when 'teacher' then buddy_class.teacher_name(v.account) end,
        'username', case r.role when 'student' then split_part(u.email, '@', 1) end,
        'classes', (select coalesce(jsonb_agg(c.name order by c.name), '[]') from buddy_class.members m join buddy_class.classes c on c.id = m.class and c.dropped_at is null where m.student = v.account),
        'page', v.page, 'since', v.since, 'me', v.account is not distinct from auth.uid()
      ) order by v.since), '[]')
      from visits v
      left join auth.users u on u.id = v.account
      left join lateral (select buddy_class.role_of(v.account) as role) r on true
      where v.seen > now() - interval '150 seconds'
    ),
    'calls', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'alias', alias, 'body', body, 'at', at) order by at desc), '[]')
              from (select * from fb_discussion.calls where at > now() - interval '24 hours' order by at desc limit 5) c)
  );
end $$;

-- p_visits empty: everybody who is there. The latest invitation takes the place of one not answered yet.
create function public.fb_site_invite(p_visits text[], p_path text, p_sender text) returns integer
language plpgsql volatile security definer
set search_path = pg_catalog, fb_site, pg_temp as $$
declare
  v_sender text := coalesce(nullif(buddy_class.one_line(p_sender, 40), ''), 'Người quản lý');
  asked integer;
begin
  perform fb_discussion.need_manager();
  delete from notes n using visits v
  where n.visit = v.visit and n.kind = 'invite' and (p_visits is null or v.visit = any (p_visits));
  insert into notes (visit, kind, path, sender)
  select visit, 'invite', p_path, v_sender from visits
  where seen > now() - interval '150 seconds' and (p_visits is null or visit = any (p_visits))
    and account is distinct from auth.uid();
  get diagnostics asked = row_count;
  return asked;
end $$;

create function public.fb_site_restart() returns void
language plpgsql volatile security definer
set search_path = pg_catalog, fb_site, pg_temp as $$
begin
  perform fb_discussion.need_manager();
  update state set restart = gen_random_uuid(), restarted_at = now()
  where restarted_at is null or restarted_at < now() - interval '30 seconds';
  if not found then raise exception 'Vừa khởi động lại xong. Bạn đợi nửa phút nhé.'; end if;
end $$;

create function public.fb_discussion_call_end(p_call uuid) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  perform need_manager();
  delete from calls where id = p_call;
end $$;

-- Every class that is open, and every student with the classes they are in.
create function public.fb_manage_classes() returns jsonb
language plpgsql stable security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
begin
  perform fb_discussion.need_manager();
  return jsonb_build_object(
    'classes', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'teacher', teacher_name(c.teacher)) order by c.name), '[]')
                from classes c where c.dropped_at is null),
    'students', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', u.id, 'name', student_name(u.id), 'username', split_part(u.email, '@', 1),
        'classes', (select coalesce(jsonb_agg(m.class), '[]') from members m join classes c on c.id = m.class and c.dropped_at is null where m.student = u.id)
      ) order by student_name(u.id)), '[]')
      from (select id, email from auth.users where role_of(id) = 'student' order by created_at desc limit 1000) u
    )
  );
end $$;

-- As if the students had typed the code themselves; they are told, and can leave again.
create function public.fb_manage_class_add(p_class uuid, p_students uuid[]) returns integer
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
declare
  v_class classes;
  one uuid;
  added integer := 0;
begin
  perform fb_discussion.need_manager();
  select * into v_class from classes where id = p_class and dropped_at is null;
  if v_class.id is null then raise exception 'Chưa thấy lớp này. Bạn tải lại trang nhé.'; end if;
  foreach one in array coalesce(p_students, '{}') loop
    continue when role_of(one) is distinct from 'student' or exists (select 1 from members where class = p_class and student = one);
    if (select count(*) from members where class = p_class) >= 100 then raise exception 'Lớp này đã đủ 100 người.'; end if;
    if (select count(*) from members m join classes c on c.id = m.class where m.student = one and c.dropped_at is null) >= 8 then
      raise exception '% đang ở 8 lớp rồi.', student_name(one);
    end if;
    insert into members (class, student) values (p_class, one);
    insert into fb_site.notes (account, kind, title, sender)
    values (one, 'class', v_class.name, coalesce(nullif(teacher_name(v_class.teacher), ''), 'thầy cô'));
    added := added + 1;
  end loop;
  return added;
end $$;

create function public.fb_manage_class_remove(p_class uuid, p_student uuid) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, buddy_class, pg_temp as $$
begin
  perform fb_discussion.need_manager();
  delete from members where class = p_class and student = p_student;
  delete from fb_site.notes where account = p_student and kind = 'class' and done_at is null
    and title = (select name from classes where id = p_class);
end $$;

-- ---------------------------------------------------------------------------
-- 2. The discussion room

alter table fb_discussion.messages drop constraint messages_channel_id_check;
alter table fb_discussion.messages add constraint messages_channel_id_check
  check (channel_id in ('chung', 'tu-hoc', 'meo-hoc', 'toan', 'khoa-hoc', 'tieng-anh',
                        'doc-sach', 'go-bai', 'on-thi', 'so-thich'));
alter table fb_discussion.messages add column pinned_at timestamptz;
alter table fb_discussion.messages add column changed_at timestamptz not null default now();
create index messages_changed on fb_discussion.messages (changed_at);

create table fb_discussion.reactions (
  message text not null references fb_discussion.messages (id) on delete cascade,
  -- The account, or the visit of somebody without one.
  who text not null check (char_length(who) <= 90),
  kind text not null check (kind in ('👍', '💡', '🎯', '🔥', '❤️')),
  at timestamptz not null default now(),
  primary key (message, who, kind)
);
alter table fb_discussion.reactions enable row level security;
revoke all on fb_discussion.reactions from public, anon, authenticated;

create function fb_discussion.signed(p_author text) returns text
language sql stable security definer set search_path = pg_catalog, pg_temp as $$
  select case when auth.uid() is not null then 'a:' || auth.uid() else 'v:' || p_author end;
$$;

-- Everything since p_since; without it the last 60 messages of every room. `mine` and `manager` are
-- known here only, so nobody can pass for somebody else. Whoever is out of the room reads nothing.
create function public.fb_discussion_feed(p_author text, p_since timestamptz default null) returns jsonb
language plpgsql volatile security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
declare
  me uuid := auth.uid();
  sign text := signed(p_author);
  -- A message written at the same moment may become visible a little later than its time says.
  since timestamptz := p_since - interval '5 seconds';
begin
  return (public.fb_discussion_room(p_author) - 'removed' - 'call') || jsonb_build_object(
    'at', now(),
    'removed', (select coalesce(jsonb_agg(id), '[]') from (select id from removed where since is null or at > since order by at desc limit 500) r),
    'messages', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'channelId', m.channel_id, 'authorId', m.author_id, 'alias', m.alias, 'className', m.class_name,
        'buddy', m.buddy, 'body', m.body, 'replyTo', m.reply_to, 'createdAt', m.created_at, 'pinned', m.pinned_at is not null,
        -- The same for all messages of one account, and nothing can be read from it.
        'writer', left(md5(coalesce('a:' || m.account, 'v:' || m.author_id)), 12),
        'mine', m.author_id = p_author or (me is not null and m.account = me),
        'manager', b.account is not null,
        'reactions', (
          select coalesce(jsonb_object_agg(k.kind, k.people), '{}')
          from (select r.kind, jsonb_agg(case when r.who = sign then p_author else left(md5(r.who), 12) end order by r.at) as people
                from reactions r where r.message = m.id group by r.kind) k
        )
      ) order by m.created_at), '[]')
      from (
        select *, row_number() over (partition by channel_id order by created_at desc) as n
        from messages
        where created_at > now() - interval '30 days' and (since is null or changed_at > since)
          and not exists (select 1 from kept_out(p_author, me))
      ) m
      left join managers b on b.account = m.account
      where m.n <= 60
    )
  );
end $$;

create function public.fb_discussion_react(p_id text, p_author text, p_kind text) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
declare sign text := signed(p_author);
begin
  if p_author is null or p_author !~ '^[A-Za-z0-9_-]{6,80}$' then raise exception 'invalid author'; end if;
  if exists (select 1 from kept_out(p_author, auth.uid())) then raise exception 'out of the room' using errcode = '42501'; end if;
  if not exists (select 1 from messages where id = p_id) then return; end if;
  delete from reactions where message = p_id and who = sign and kind = p_kind;
  if not found then
    if (select count(*) from reactions where who = sign and at > now() - interval '10 seconds') >= 20 then raise exception 'too many reactions'; end if;
    insert into reactions (message, who, kind) values (p_id, sign, p_kind);
  end if;
  update messages set changed_at = now() where id = p_id;
end $$;

-- Five pins in a room; the sixth takes the place of the oldest.
create function public.fb_discussion_pin(p_id text, p_author text, p_on boolean) returns void
language plpgsql volatile security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  if exists (select 1 from kept_out(p_author, auth.uid())) then raise exception 'out of the room' using errcode = '42501'; end if;
  update messages set pinned_at = case when p_on then now() end, changed_at = now() where id = p_id;
  update messages set pinned_at = null, changed_at = now()
  where id in (select id from messages where pinned_at is not null and channel_id = (select channel_id from messages where id = p_id)
               order by pinned_at desc offset 5);
end $$;

-- As before, and: the account that wrote a message takes it back from any device, and the others hear of it.
create or replace function public.fb_discussion_delete(p_id text, p_delete_token text) returns boolean
language plpgsql security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  delete from messages
  where id = p_id
    and (delete_hash = encode(sha256(convert_to(coalesce(p_delete_token, ''), 'UTF8')), 'hex') or account = auth.uid());
  if not found then return false; end if;
  insert into removed (id) values (p_id) on conflict do nothing;
  return true;
end $$;

-- ---------------------------------------------------------------------------
-- Who may knock at which door

revoke all on function fb_discussion.signed(text) from public, anon, authenticated;
do $$
declare door text;
begin
  foreach door in array array[
    'fb_site_online()', 'fb_site_invite(text[],text,text)', 'fb_site_restart()', 'fb_discussion_call_end(uuid)',
    'fb_manage_classes()', 'fb_manage_class_add(uuid,uuid[])', 'fb_manage_class_remove(uuid,uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', door);
    execute format('grant execute on function public.%s to authenticated', door);
  end loop;
  foreach door in array array[
    'fb_pulse(text,text)', 'fb_note_done(uuid,text)', 'fb_discussion_feed(text,timestamptz)',
    'fb_discussion_react(text,text,text)', 'fb_discussion_pin(text,text,boolean)'
  ] loop
    execute format('revoke all on function public.%s from public', door);
    execute format('grant execute on function public.%s to anon, authenticated', door);
  end loop;
end $$;

commit;
