-- =============================================================
--  ReacTrack · supabase-inventory-and-account.sql   (app v0.19)
--  Run this ONCE in your Supabase project, AFTER supabase-setup.sql
--  and supabase-sharing.sql:
--    Supabase → SQL Editor → New query → paste everything → Run.
--  Running it twice does no harm.
--
--  It does two things:
--   1. lets the INVENTORY travel to the cloud, so the compounds you write
--      down on the phone are also on the computer (and the other way round);
--   2. adds the button "Delete my account and my data" of the app: a
--      function that really erases everything of that person.
--
--  Until it is run, the app works as before: the inventory stays on each
--  device and the delete button says that it is not set up yet.
-- =============================================================


-- 1. THE INVENTORY TRAVELS TOO ------------------------------------
-- Until now a row of "items" could only be a notebook or a reaction.
-- Now it can also be an entry of the inventory. Everything else (who may
-- read and write each row) stays exactly as it was: an inventory entry has
-- no notebook, so the rules leave it to its own account, like a private
-- notebook. Nobody else sees it.
alter table public.items drop constraint if exists items_kind_check;
alter table public.items
  add constraint items_kind_check check (kind in ('notebook', 'experiment', 'inventory'));


-- 2. DELETE MY ACCOUNT AND MY DATA --------------------------------
-- What it erases, for the person who calls it:
--   · the account itself (and with it, because of "on delete cascade",
--     their notebooks, reactions, inventory, memberships, comments,
--     reports, shared reactions and public profile);
--   · the invitations sent to their e-mail or sent by them;
--   · the reproducibility reports written about their reactions.
-- The messages sent with "Send feedback" are kept, but without the
-- account: they stop pointing at anybody (that is what "on delete set
-- null" does in supabase-feedback.sql).
--
-- WARNING, and the app says it too before erasing: a reaction created in a
-- SHARED notebook also goes away for the rest of the group. There is no
-- undo. The app offers to export a full backup first.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare
  me uuid := auth.uid();
  my_email text := lower(auth.jwt() ->> 'email');
begin
  if me is null then
    raise exception 'there is nobody signed in';
  end if;

  -- The tables that do not point at the account with "cascade"
  delete from public.invitations where lower(email) = my_email or lower(invited_by) = my_email;
  delete from public.reports where author_id = me;
  delete from public.reaction_shares where lower(email) = my_email or lower(shared_by) = my_email;

  -- And the account: everything else goes with it
  delete from auth.users where id = me;
end $$;

-- Only a signed-in person may call it, and only for themselves (the
-- function never takes an account as an argument: it always uses the one
-- that is signed in).
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
