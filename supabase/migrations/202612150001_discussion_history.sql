-- Message history for the "Phòng thảo luận" room (src/discussion).
--
-- The room runs on Supabase Realtime broadcast, which keeps nothing: after a
-- refresh, history only came back if another student was online. This stores
-- the recent messages so every device can load them.
--
-- Access is only through the three functions below; the table itself is not
-- reachable from the API. Messages are kept for 30 days and at most 200 per
-- channel. Clients still run their own sanitising and rule moderation on every
-- message they read back (sanitizePeerMessage), exactly as for live messages.
begin;

create schema if not exists fb_discussion;
revoke all on schema fb_discussion from public, anon, authenticated;

create table fb_discussion.messages (
  id text primary key
    check (id ~ '^[A-Za-z0-9_-]{6,80}$' and id !~ '^(seed|system)-'),
  channel_id text not null
    check (channel_id in ('tu-hoc', 'meo-hoc', 'toan', 'khoa-hoc', 'tieng-anh',
                          'doc-sach', 'go-bai', 'on-thi', 'so-thich')),
  author_id text not null
    check (author_id ~ '^[A-Za-z0-9_-]{6,80}$' and author_id !~ '^(seed|system)-'),
  alias text not null check (char_length(alias) between 1 and 40),
  class_name text not null check (char_length(class_name) between 1 and 14),
  buddy text not null check (char_length(buddy) between 1 and 20),
  body text not null check (char_length(btrim(body)) between 1 and 500),
  reply_to jsonb
    check (reply_to is null
           or (jsonb_typeof(reply_to) = 'object' and octet_length(reply_to::text) <= 400)),
  -- sha256 of a random token only the sender's device keeps, to delete later.
  delete_hash text not null check (delete_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
create index messages_channel_time on fb_discussion.messages (channel_id, created_at desc);
create index messages_author_time on fb_discussion.messages (author_id, created_at desc);
alter table fb_discussion.messages enable row level security;
revoke all on fb_discussion.messages from public, anon, authenticated;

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
  if (select count(*) from messages where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'room busy';
  end if;
  if (select count(*) from messages
      where author_id = p_author and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'too many messages';
  end if;

  insert into messages (id, channel_id, author_id, alias, class_name, buddy, body, reply_to, delete_hash)
  values (p_id, p_channel, p_author, btrim(p_alias), btrim(p_class), p_buddy, btrim(p_body), p_reply,
          encode(sha256(convert_to(p_delete_token, 'UTF8')), 'hex'))
  on conflict (id) do nothing;

  delete from messages where created_at < now() - interval '30 days';
  delete from messages m
  where m.channel_id = p_channel
    and m.id not in (select id from messages where channel_id = p_channel
                     order by created_at desc limit 200);
end $$;

create or replace function public.fb_discussion_history() returns jsonb
language sql stable security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
  select coalesce(jsonb_object_agg(channel_id, list), '{}'::jsonb)
  from (
    select channel_id,
           jsonb_agg(jsonb_build_object(
             'id', id, 'channelId', channel_id, 'authorId', author_id,
             'alias', alias, 'className', class_name, 'buddy', buddy,
             'body', body, 'replyTo', reply_to, 'createdAt', created_at
           ) order by created_at) as list
    from (
      select *, row_number() over (partition by channel_id order by created_at desc) as n
      from messages
      where created_at > now() - interval '30 days'
    ) recent
    where n <= 60
    group by channel_id
  ) per_channel;
$$;

create or replace function public.fb_discussion_delete(p_id text, p_delete_token text) returns boolean
language plpgsql security definer
set search_path = pg_catalog, fb_discussion, pg_temp as $$
declare removed int;
begin
  delete from messages
  where id = p_id
    and delete_hash = encode(sha256(convert_to(coalesce(p_delete_token, ''), 'UTF8')), 'hex');
  get diagnostics removed = row_count;
  return removed > 0;
end $$;

revoke all on function public.fb_discussion_post(text, text, text, text, text, text, text, jsonb, text) from public;
revoke all on function public.fb_discussion_history() from public;
revoke all on function public.fb_discussion_delete(text, text) from public;
grant execute on function public.fb_discussion_post(text, text, text, text, text, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.fb_discussion_history() to anon, authenticated;
grant execute on function public.fb_discussion_delete(text, text) to anon, authenticated;

commit;
