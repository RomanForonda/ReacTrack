-- =============================================================
--  ReacTrack · supabase-setup.sql
--  Run this ONCE in your Supabase project:
--    Supabase → SQL Editor → New query → paste everything → Run.
--  It creates:
--   1. the "items" table (one row per notebook or experiment),
--   2. the rules so each user only sees their OWN rows (RLS),
--   3. the private storage "files" for papers, photos and spectra.
--  For shared notebooks, run supabase-sharing.sql afterwards.
--  Running it twice does no harm.
-- =============================================================

-- 1. TABLE --------------------------------------------------------
create table if not exists public.items (
  user_id    uuid        not null default auth.uid() references auth.users on delete cascade,
  kind       text        not null check (kind in ('notebook', 'experiment', 'inventory')),
  id         text        not null,
  data       jsonb,                          -- the notebook / experiment (null if deleted)
  deleted    boolean     not null default false,
  modified   text,                           -- date of the change on the device
  updated_at timestamptz not null default now(), -- date it reached the server
  primary key (user_id, kind, id)
);

create index if not exists items_user_updated on public.items (user_id, updated_at);

-- The server writes "updated_at" itself on every change
create or replace function public.items_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists items_touch on public.items;
create trigger items_touch before insert or update on public.items
  for each row execute function public.items_touch();

-- 2. SECURITY: each user only reads and writes their own rows -------
-- Permissions on the table: only signed-in users ("authenticated") may use it,
-- visitors without an account ("anon") may not. New Supabase projects do not
-- give these permissions automatically, so we give them here.
grant select, insert, update, delete on public.items to authenticated;
revoke all on public.items from anon;

-- And the row rules: of the table, each user only sees their own rows.
-- (supabase-sharing.sql replaces this rule with the rules of shared notebooks.
--  If you already ran it and run this file again, run supabase-sharing.sql again too.)
alter table public.items enable row level security;

drop policy if exists "items: own rows" on public.items;
create policy "items: own rows" on public.items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 3. FILES: private bucket, one folder per user ("<user id>/<file id>") --
insert into storage.buckets (id, name, public)
values ('files', 'files', false)
on conflict (id) do nothing;

drop policy if exists "files: read own" on storage.objects;
create policy "files: read own" on storage.objects
  for select to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "files: upload own" on storage.objects;
create policy "files: upload own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "files: update own" on storage.objects;
create policy "files: update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "files: delete own" on storage.objects;
create policy "files: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = auth.uid()::text);
