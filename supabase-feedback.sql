-- =============================================================
--  ReacTrack · supabase-feedback.sql
--  Run this ONCE in your Supabase project (after supabase-setup.sql):
--    Supabase → SQL Editor → New query → paste everything → Run.
--  Running it twice does no harm.
--
--  It creates the "feedback" table: the messages people send with the
--  button "Send feedback" of the app (problems, ideas, questions).
--
--  Where to read them:
--    Supabase → Table editor → feedback   (newest at the top)
--  Nobody can read them from the app: only you, from Supabase.
--  Until this file is run, the button politely says that sending
--  feedback is not set up yet.
-- =============================================================

-- 1. TABLE --------------------------------------------------------
create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id    uuid        default auth.uid() references auth.users on delete set null,
  kind       text        not null default 'other' check (kind in ('bug', 'idea', 'other')),
  message    text        not null check (char_length(btrim(message)) between 5 and 4000),
  email      text        check (char_length(email) <= 200),
  context    jsonb,      -- version, language, screen, browser (no notebook data)
  handled    boolean     not null default false  -- tick it when you have answered
);

create index if not exists feedback_created on public.feedback (created_at desc);

-- 2. SECURITY -----------------------------------------------------
-- Anyone using the app may WRITE a message (also without an account, so a
-- problem can be reported before signing in), but NOBODY may read, change
-- or delete them from the app: only you, from the Supabase panel.
grant insert on public.feedback to authenticated, anon;
revoke select, update, delete on public.feedback from authenticated, anon;

alter table public.feedback enable row level security;

drop policy if exists "feedback: anyone writes" on public.feedback;
create policy "feedback: anyone writes" on public.feedback
  for insert to authenticated, anon
  with check (user_id is null or user_id = auth.uid());

-- 3. AGAINST ABUSE ------------------------------------------------
-- At most 20 messages per day and account. Without an account the limit
-- is counted all together (anonymous messages), so the table cannot be
-- filled by somebody who never signs in.
create or replace function public.feedback_daily_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  recent int;
  maximum int := case when auth.uid() is null then 50 else 20 end;
begin
  select count(*) into recent from public.feedback
   where created_at > now() - interval '1 day'
     and (user_id is not distinct from auth.uid());
  if recent >= maximum then
    raise exception 'daily limit reached (% messages per day)', maximum;
  end if;
  return new;
end $$;
revoke execute on function public.feedback_daily_limit() from public, anon, authenticated;

drop trigger if exists feedback_daily on public.feedback;
create trigger feedback_daily before insert on public.feedback
  for each row execute function public.feedback_daily_limit();
