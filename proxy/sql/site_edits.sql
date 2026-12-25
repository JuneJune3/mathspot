-- APPLIED 2026-12-25. Saves the admin's changes to games, movies, bookmarks and apps. Everyone can read, only the admin can write.
create table public.site_edits (
  section text not null check (section in ('games','movies','bookmarks','apps')),
  key text not null check (char_length(key) between 1 and 500),
  hidden boolean not null default false,
  item jsonb check (item is null or (jsonb_typeof(item) = 'object' and char_length(item::text) < 3000)),
  updated_at timestamptz not null default now(),
  primary key (section, key)
);
alter table public.site_edits enable row level security;
revoke all on public.site_edits from anon, authenticated;
grant select on public.site_edits to anon, authenticated;
grant insert, update, delete on public.site_edits to authenticated;
create policy "everyone sees site edits" on public.site_edits for select to anon, authenticated using (true);
create policy "admin adds site edits" on public.site_edits for insert to authenticated with check (public.is_game_admin());
create policy "admin changes site edits" on public.site_edits for update to authenticated using (public.is_game_admin()) with check (public.is_game_admin());
create policy "admin removes site edits" on public.site_edits for delete to authenticated using (public.is_game_admin());
