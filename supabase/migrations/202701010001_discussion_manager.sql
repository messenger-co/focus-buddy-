-- Managers of the "Phòng thảo luận" room: they delete any message, send people out of
-- the room for a while, and send a word to everybody in it.
--
-- The room runs from browser to browser (Realtime broadcast), so nothing a browser says
-- about itself is believed. Who is a manager, who is out, which messages are gone and the
-- last word to everybody are read from fb_discussion_room; a broadcast only says "look again".
--
-- A manager is named by hand, by the owner of the database:
--   insert into fb_discussion.managers select id from auth.users where email = '…';
begin;

create table fb_discussion.managers (
  account uuid primary key references auth.users(id) on delete cascade
);

-- The account behind a saved message, so that sending somebody out holds after a refresh.
alter table fb_discussion.messages add column account uuid references auth.users(id) on delete set null;

create table fb_discussion.removed (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{6,80}$'),
  at timestamptz not null default now()
);

create table fb_discussion.outside (
  author_id text primary key check (author_id ~ '^[A-Za-z0-9_-]{6,80}$'),
  account uuid references auth.users(id) on delete cascade,
  alias text not null check (char_length(alias) between 1 and 40),
  -- Empty: until a manager lets them in again.
  until timestamptz,
  at timestamptz not null default now()
);
create index outside_account on fb_discussion.outside (account);

create table fb_discussion.calls (
  id uuid primary key default gen_random_uuid(),
  channel_id text not null,
  alias text not null check (char_length(alias) between 1 and 40),
  body text not null check (char_length(btrim(body)) between 1 and 300),
  at timestamptz not null default now()
);

alter table fb_discussion.managers enable row level security;
alter table fb_discussion.removed enable row level security;
alter table fb_discussion.outside enable row level security;
alter table fb_discussion.calls enable row level security;
revoke all on fb_discussion.managers, fb_discussion.removed, fb_discussion.outside, fb_discussion.calls
  from public, anon, authenticated;

create function fb_discussion.manages(p_account uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
  select p_account is not null and exists (select 1 from managers where account = p_account);
$$;

create function fb_discussion.need_manager() returns void
language plpgsql stable security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  if not manages(auth.uid()) then raise exception 'managers only' using errcode = '42501'; end if;
end $$;

-- The row that keeps this visit or this account out now, if there is one.
create function fb_discussion.kept_out(p_author text, p_account uuid) returns setof fb_discussion.outside
language sql stable security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
  select * from outside
  where (author_id = p_author or account = p_account)
    and (until is null or until > now())
    and not manages(p_account)
  order by until desc nulls first limit 1;
$$;

-- What a browser needs to know about the room.
create function public.fb_discussion_room(p_author text) returns jsonb
language plpgsql security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
declare me uuid := auth.uid(); boss boolean := manages(auth.uid()); mine outside;
begin
  -- Somebody sent out before they had saved a message: from now on the account is known.
  if me is not null and not boss then
    update outside set account = me where author_id = p_author and account is null;
  end if;
  select * into mine from kept_out(p_author, me);
  return jsonb_build_object(
    'manager', boss,
    'out', case when mine.author_id is null then null else jsonb_build_object('until', mine.until) end,
    'outside', coalesce((select jsonb_agg(author_id) from outside where until is null or until > now()), '[]'::jsonb),
    'removed', coalesce((select jsonb_agg(id) from (select id from removed order by at desc limit 500) r), '[]'::jsonb),
    'call', (select jsonb_build_object('id', id, 'channelId', channel_id, 'alias', alias, 'body', body, 'at', at)
             from calls where at > now() - interval '24 hours' order by at desc limit 1),
    'people', case when boss then coalesce((
        select jsonb_agg(jsonb_build_object('author', author_id, 'alias', alias, 'until', until) order by at desc)
        from outside where until is null or until > now()), '[]'::jsonb)
      else '[]'::jsonb end);
end $$;

create function public.fb_discussion_remove(p_id text) returns void
language plpgsql security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  perform need_manager();
  insert into removed (id) values (p_id) on conflict do nothing;
  delete from messages where id = p_id;
  delete from removed where at < now() - interval '40 days';
end $$;

-- p_hours empty: until let in again. p_wipe also takes away everything they have written.
create function public.fb_discussion_send_out(p_author text, p_alias text, p_hours integer, p_wipe boolean) returns void
language plpgsql security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
declare who uuid;
begin
  perform need_manager();
  if p_hours is not null and p_hours not between 1 and 720 then raise exception 'invalid time'; end if;
  select account into who from messages
  where author_id = p_author and account is not null order by created_at desc limit 1;
  if who = auth.uid() or manages(who) then raise exception 'a manager stays'; end if;
  insert into outside (author_id, account, alias, until)
  values (p_author, who, left(btrim(p_alias), 40), now() + make_interval(hours => p_hours))
  on conflict (author_id) do update
    set account = coalesce(excluded.account, outside.account), until = excluded.until, at = now();
  if p_wipe then
    with gone as (delete from messages where author_id = p_author or account = who returning id)
    insert into removed (id) select id from gone on conflict do nothing;
  end if;
  delete from outside where until < now() - interval '1 day';
end $$;

create function public.fb_discussion_let_in(p_author text) returns void
language plpgsql security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  perform need_manager();
  delete from outside o
  where o.author_id = p_author
     or o.account = (select account from outside where author_id = p_author);
end $$;

create function public.fb_discussion_call(p_channel text, p_alias text, p_body text) returns void
language plpgsql security definer set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  perform need_manager();
  if exists (select 1 from calls where at > now() - interval '15 seconds') then
    raise exception 'called just now';
  end if;
  insert into calls (channel_id, alias, body) values (p_channel, left(btrim(p_alias), 40), btrim(p_body));
  delete from calls where at < now() - interval '7 days';
end $$;

-- As before, and: nobody who is out writes, a removed message does not come back, and the account is kept.
create or replace function public.fb_discussion_post(
  p_id text, p_channel text, p_author text, p_alias text, p_class text,
  p_buddy text, p_body text, p_reply jsonb, p_delete_token text
) returns void
language plpgsql security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
begin
  if p_delete_token is null or char_length(p_delete_token) not between 32 and 120 then
    raise exception 'invalid token';
  end if;
  if exists (select 1 from kept_out(p_author, auth.uid())) then
    raise exception 'out of the room' using errcode = '42501';
  end if;
  if exists (select 1 from removed where id = p_id) then return; end if;
  if (select count(*) from messages where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'room busy';
  end if;
  if (select count(*) from messages
      where author_id = p_author and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'too many messages';
  end if;

  insert into messages (id, channel_id, author_id, alias, class_name, buddy, body, reply_to, delete_hash, account)
  values (p_id, p_channel, p_author, btrim(p_alias), btrim(p_class), p_buddy, btrim(p_body), p_reply,
          encode(sha256(convert_to(p_delete_token, 'UTF8')), 'hex'), auth.uid())
  on conflict (id) do nothing;

  delete from messages where created_at < now() - interval '30 days';
  delete from messages m
  where m.channel_id = p_channel
    and m.id not in (select id from messages where channel_id = p_channel
                     order by created_at desc limit 200);
end $$;

revoke all on function fb_discussion.manages(uuid), fb_discussion.need_manager(),
  fb_discussion.kept_out(text, uuid) from public, anon, authenticated;
revoke all on function public.fb_discussion_room(text), public.fb_discussion_remove(text),
  public.fb_discussion_send_out(text, text, integer, boolean), public.fb_discussion_let_in(text),
  public.fb_discussion_call(text, text, text) from public, anon, authenticated;
grant execute on function public.fb_discussion_room(text) to anon, authenticated;
grant execute on function public.fb_discussion_remove(text), public.fb_discussion_let_in(text),
  public.fb_discussion_send_out(text, text, integer, boolean),
  public.fb_discussion_call(text, text, text) to authenticated;

commit;
