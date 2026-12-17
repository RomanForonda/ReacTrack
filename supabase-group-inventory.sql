-- =============================================================
--  ReacTrack · supabase-group-inventory.sql   (v0.20)
--  THE INVENTORY OF A GROUP: shared bottles, not only mine.
--
--  Run this ONCE in Supabase (SQL Editor → New query → paste → Run),
--  after supabase-setup.sql, supabase-sharing.sql and
--  supabase-inventory-and-account.sql.
--
--  WHAT IT CHANGES, AND WHY
--
--  An entry of the inventory that belongs to a group carries the id of
--  the shared notebook of that group (data->>'notebookId'), exactly like
--  a reaction. So it is already READ by everybody in the notebook: the
--  rule "items: read" of supabase-sharing.sql takes care of that, and
--  nothing has to be done here for it.
--
--  Writing is different. For REACTIONS the rule is strict on purpose: a
--  member edits only the reactions he or she wrote, so nobody can change
--  somebody else's results. A SHARED BOTTLE is the opposite: whoever
--  takes the last 20 mL has to be able to write it down, even if another
--  person was the one who added that bottle to the list.
--
--  So, and ONLY for kind = 'inventory':
--    owner and member of the notebook → may add, change and remove any
--                                       entry of that group inventory
--    reader                           → only sees it
--    anybody else                     → nothing
--
--  A PERSONAL entry (no notebookId) does not change: it stays yours and
--  only yours.
-- =============================================================


-- 1. MAY I SAVE THIS ROW? ---------------------------------------------
-- The same function as in supabase-sharing.sql with one more case in
-- the middle, the one about the inventory of a group.
create or replace function public.may_save(k text, item_id text, owner uuid, nb text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    -- a notebook: only its owner (and if it is shared, only with the owner role)
    when k = 'notebook' then
      owner = auth.uid() and (not public.is_shared(item_id) or public.my_role(item_id) = 'owner')

    -- a bottle of the inventory of a group: owner and member write it,
    -- whoever wrote it down first (a shared bottle is everybody's)
    when k = 'inventory' and nb is not null and public.is_shared(nb) then
      coalesce(public.my_role(nb) in ('owner', 'member'), false)

    -- a reaction (and a personal entry of the inventory): my own one where
    -- I may write, or (owner of the notebook) one of a person who is or
    -- was in it. (Before v0.14 the owner could save a row "written by" ANY
    -- account: he could fake the author of a reaction.)
    else
      (owner = auth.uid() and public.can_write(nb))
      or (coalesce(public.my_role(nb) = 'owner', false)
          and (exists (select 1 from public.members m where m.notebook_id = nb and m.user_id = owner)
               or exists (select 1 from public.items x
                          where x.user_id = owner and x.kind = k and x.id = item_id and x.notebook_id = nb)))
  end
$$;


-- 2. THE RULES THAT LET THE CHANGE THROUGH ----------------------------
-- "with check" already asks may_save(), but "using" says which rows I am
-- allowed to touch at all, and it only knew about my own rows and the
-- notebooks I own. The inventory of my group is added to it.
drop policy if exists "items: change" on public.items;
create policy "items: change" on public.items
  for update to authenticated
  using (user_id = auth.uid()
         or public.my_role(notebook_id) = 'owner'
         or (kind = 'inventory'
             and coalesce(public.my_role(notebook_id) in ('owner', 'member'), false)))
  with check (public.may_save(kind, id, user_id,
    case when kind = 'notebook' then id else data->>'notebookId' end));

-- The app does not really erase rows (it marks them as deleted, so the
-- other devices find out), but if one day it does, the same rule applies.
drop policy if exists "items: remove" on public.items;
create policy "items: remove" on public.items
  for delete to authenticated
  using (user_id = auth.uid()
         or (kind = 'inventory'
             and coalesce(public.my_role(notebook_id) in ('owner', 'member'), false)));


-- 3. CHECK (optional) --------------------------------------------------
-- Sign in with two accounts of the same shared notebook and write down a
-- bottle in the group inventory with one of them: the other one must see
-- it and must be able to change the amount that is left.
