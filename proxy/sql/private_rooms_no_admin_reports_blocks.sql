-- NOT APPLIED YET. Takes the site admin out of private rooms, adds member reports, blocks and owner "remove person".
create or replace function public.chat_is_public(r text) returns boolean language sql immutable set search_path to '' as $$ select r in ('general','games','help') $$;
create or replace function public.chat_owns_room(r text) returns boolean language sql stable security definer set search_path to '' as $$ select exists (select 1 from public.chat_rooms c where c.id::text = r and c.owner = auth.uid()) $$;
create or replace function public.chat_can_access(r text) returns boolean language sql stable security definer set search_path to '' as $$
  select r in ('general','games','help')
      or exists (select 1 from public.chat_members m where m.room_id::text = r and m.user_id = auth.uid());
$$;
alter policy "owner or admin deletes room" on public.chat_rooms using (owner = auth.uid());
alter policy "owner or admin deletes room" on public.chat_rooms rename to "owner deletes room";
alter policy "see own memberships" on public.chat_members using (user_id = auth.uid());
alter policy "delete own or admin" on public.chat_messages using (user_id = auth.uid() or (public.is_game_admin() and public.chat_is_public(room)) or public.chat_owns_room(room));
alter policy "delete own or admin" on public.chat_messages rename to "delete own, admin in public, owner in own room";

create table public.chat_reports (
  id bigint generated always as identity primary key,
  message_id bigint not null, reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reported_user uuid not null, reported_name text not null, body text not null, is_private boolean not null,
  sent_at timestamptz not null, created_at timestamptz not null default now(), unique (reporter, message_id));
alter table public.chat_reports enable row level security;
create policy "admin reads reports" on public.chat_reports for select to authenticated using (public.is_game_admin());
create policy "admin clears reports" on public.chat_reports for delete to authenticated using (public.is_game_admin());
create table public.chat_blocks (user_id uuid primary key references auth.users(id) on delete cascade, name text not null, created_at timestamptz not null default now());
alter table public.chat_blocks enable row level security;
create policy "admin manages blocks" on public.chat_blocks for all to authenticated using (public.is_game_admin()) with check (public.is_game_admin());
create policy "see own block" on public.chat_blocks for select to authenticated using (user_id = auth.uid());
revoke all on public.chat_reports, public.chat_blocks from anon;
grant select, delete on public.chat_reports to authenticated;
grant select, insert, delete on public.chat_blocks to authenticated;

create or replace function public.report_chat_message(p_id bigint) returns void language plpgsql security definer set search_path to '' as $$
declare m record; n int;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into m from public.chat_messages x where x.id = p_id;
  if m.id is null or not public.chat_can_access(m.room) then raise exception 'Message not found'; end if;
  if m.user_id = auth.uid() then raise exception 'That is your own message'; end if;
  select count(*) into n from public.chat_reports r where r.reporter = auth.uid() and r.created_at > now() - interval '1 day';
  if n >= 20 then raise exception 'Too many reports today'; end if;
  insert into public.chat_reports(message_id, reporter, reported_user, reported_name, body, is_private, sent_at)
  values (m.id, auth.uid(), m.user_id, m.name, m.body, not public.chat_is_public(m.room), m.created_at) on conflict do nothing;
end $$;
create or replace function public.chat_room_people(p_room uuid) returns table(user_id uuid, nickname text, is_owner boolean) language sql stable security definer set search_path to '' as $$
  select m.user_id, coalesce(p.nickname, 'Unknown'), r.owner = m.user_id from public.chat_members m join public.chat_rooms r on r.id = m.room_id left join public.chat_profiles p on p.user_id = m.user_id
  where m.room_id = p_room and public.chat_can_access(p_room::text) order by 3 desc, 2 $$;
create or replace function public.kick_chat_member(p_room uuid, p_user uuid) returns text language plpgsql security definer set search_path to '' as $$
declare c text;
begin
  if not public.chat_owns_room(p_room::text) then raise exception 'Only the room owner can do that'; end if;
  if p_user = auth.uid() then raise exception 'You own this room'; end if;
  delete from public.chat_members m where m.room_id = p_room and m.user_id = p_user;
  c := upper(substr(md5(gen_random_uuid()::text), 1, 8));
  update public.chat_rooms set code = c where id = p_room;
  return c;
end $$;
revoke all on function public.report_chat_message(bigint), public.chat_room_people(uuid), public.kick_chat_member(uuid, uuid), public.chat_owns_room(text) from public, anon;
grant execute on function public.report_chat_message(bigint), public.chat_room_people(uuid), public.kick_chat_member(uuid, uuid), public.chat_owns_room(text), public.chat_is_public(text) to authenticated;

create or replace function public.chat_before_insert() returns trigger language plpgsql set search_path to '' as $$
declare nick text; recent int;
begin
  new.user_id := auth.uid();
  select p.nickname into nick from public.chat_profiles p where p.user_id = auth.uid();
  if nick is null then raise exception 'Pick a nickname first'; end if;
  if exists (select 1 from public.chat_blocks b where b.user_id = auth.uid()) then raise exception 'You are blocked from chat'; end if;
  new.name := nick;
  new.body := btrim(new.body);
  if length(new.body) = 0 or length(new.body) > 500 then raise exception 'Messages must be 1 to 500 characters'; end if;
  select count(*) into recent from public.chat_messages m where m.user_id = auth.uid() and m.created_at > now() - interval '10 seconds';
  if recent >= 5 then raise exception 'Slow down a little'; end if;
  new.created_at := now();
  return new;
end $$;
