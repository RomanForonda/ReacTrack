-- =============================================================
--  ReacTrack · supabase-sharing.sql   (app v0.14)
--  SHARED NOTEBOOKS. Run it ONCE, AFTER supabase-setup.sql:
--    Supabase → SQL Editor → New query → paste everything → Run.
--  Running it twice does no harm.
--
--  It adds:
--   1. "notebook_id" in each row of "items" (the server calculates it),
--   2. "members": who is in each shared notebook, and with which role:
--        owner  = sees and edits everything, decides who is in
--        member = sees everything, creates reactions, edits only HIS/HER OWN
--        reader = only sees (and can comment)
--   3. "invitations": invitations not accepted yet,
--   4. "comments": comments on a reaction (e.g. "the mmol of X are wrong"),
--      "reaction_shares": ONE reaction shared (read only) with someone outside,
--      "reports": reproducibility reports (someone repeated it: did it work?),
--   5. new security rules for "items" and for the files.
--   9. PUBLIC notebooks: "profiles" (public name), and the "Discover" search,
--      and (v0.22) "flags": reports of content in Discover, for moderation,
--  10. limits against abuse (sizes, reports and comments per day).
--  (v0.12 added reaction_shares and reports, v0.13 public notebooks: if you
--   had run an older copy of this file, just run the whole file again.
--   It can be run as many times as needed.)
--
--  Rule of the group: a reaction created in a shared notebook belongs to
--  that notebook. If someone leaves (or is removed from) the notebook,
--  his/her reactions stay in it, like a paper notebook stays in the lab.
-- =============================================================


-- 1. NOTEBOOK OF EACH ROW ------------------------------------------
-- For a notebook it is its own id; for a reaction, data.notebookId.
alter table public.items add column if not exists notebook_id text
  generated always as (case when kind = 'notebook' then id else data->>'notebookId' end) stored;

create index if not exists items_notebook on public.items (notebook_id, updated_at);

-- The id of a notebook can only exist once: nobody can create a notebook
-- with the id of someone else's notebook to "get into" it.
create unique index if not exists items_notebook_unique on public.items (id) where kind = 'notebook';


-- 2. MEMBERS --------------------------------------------------------
create table if not exists public.members (
  notebook_id text        not null,
  user_id     uuid        not null references auth.users on delete cascade,
  email       text,
  role        text        not null check (role in ('owner', 'member', 'reader')),
  created_at  timestamptz not null default now(),
  primary key (notebook_id, user_id)
);


-- 3. INVITATIONS (by e-mail; they appear in the app of that account) --
create table if not exists public.invitations (
  notebook_id   text        not null,
  email         text        not null check (email = lower(email)),
  role          text        not null check (role in ('member', 'reader')),
  notebook_name text,
  invited_by    text        default (auth.jwt() ->> 'email'),
  created_at    timestamptz not null default now(),
  primary key (notebook_id, email)
);


-- 4. COMMENTS ---------------------------------------------------------
create table if not exists public.comments (
  id            uuid        primary key default gen_random_uuid(),
  notebook_id   text        not null,
  experiment_id text        not null,
  user_id       uuid        not null default auth.uid() references auth.users on delete cascade,
  email         text        default (auth.jwt() ->> 'email'),
  body          text        not null check (char_length(body) between 1 and 4000),
  resolved      boolean     not null default false,
  created_at    timestamptz not null default now()
);

create index if not exists comments_experiment on public.comments (experiment_id, created_at);

-- 4b. ONE REACTION SHARED (read only) with someone outside the notebook ----
-- owner_id = author of the reaction (user_id of its row in "items")
create table if not exists public.reaction_shares (
  experiment_id text        not null,
  owner_id      uuid        not null references auth.users on delete cascade,
  email         text        not null check (email = lower(email)),
  title         text,                  -- "code · title", to show it in the list
  shared_by     text        default (auth.jwt() ->> 'email'),
  created_at    timestamptz not null default now(),
  primary key (experiment_id, owner_id, email)
);

-- 4c. REPRODUCIBILITY REPORTS: someone repeated the reaction. Did it work? --
create table if not exists public.reports (
  id            uuid        primary key default gen_random_uuid(),
  experiment_id text        not null,
  author_id     uuid        not null,  -- author of the REACTION (not of the report)
  user_id       uuid        not null default auth.uid() references auth.users on delete cascade,
  email         text        default (auth.jwt() ->> 'email'),
  outcome       text        not null check (outcome in ('reproduced', 'partial', 'failed')),
  yield_percent numeric     check (yield_percent between 0 and 100),
  notes         text        check (char_length(notes) <= 4000),
  reply         text        check (char_length(reply) <= 4000), -- answer of the author
  replied_at    timestamptz,
  created_at    timestamptz not null default now()
);

create index if not exists reports_experiment on public.reports (experiment_id, created_at);
-- For the report counts of the cards (sharing.js asks by author)
create index if not exists reports_author on public.reports (author_id);

-- ONE report per person and reaction (v0.14): so nobody can inflate the
-- rating of a researcher by sending many. If there were repeated ones
-- (older versions), only the most recent one of each person is kept.
delete from public.reports r
  using public.reports newer
  where newer.experiment_id = r.experiment_id and newer.author_id = r.author_id
    and newer.user_id = r.user_id
    and (newer.created_at, newer.id) > (r.created_at, r.id);
create unique index if not exists reports_one_per_person
  on public.reports (experiment_id, author_id, user_id);


-- 5. HELPER FUNCTIONS -------------------------------------------------
-- "security definer" = they run with full rights, so the rules below can
-- look at "members" without going round in circles.

-- My role in a notebook: 'owner', 'member', 'reader' or null (not in it)
create or replace function public.my_role(nb text) returns text
language sql stable security definer set search_path = public as $$
  select role from public.members where notebook_id = nb and user_id = auth.uid()
$$;

-- Is the notebook shared (does it have members)?
create or replace function public.is_shared(nb text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where notebook_id = nb)
$$;

-- May I save MY OWN reactions in this notebook?
--  shared notebook     → only owner and member
--  not shared notebook → yes, unless the notebook belongs to someone else
create or replace function public.can_write(nb text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when nb is null then true
    when public.is_shared(nb) then coalesce(public.my_role(nb) in ('owner', 'member'), false)
    else not exists (select 1 from public.items
                     where kind = 'notebook' and id = nb and user_id <> auth.uid())
  end
$$;

-- May I save this row of "items"? (k = kind, owner = user_id of the row)
create or replace function public.may_save(k text, item_id text, owner uuid, nb text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    -- a notebook: only its owner (and if it is shared, only with the owner role)
    when k = 'notebook' then
      owner = auth.uid() and (not public.is_shared(item_id) or public.my_role(item_id) = 'owner')
    -- a reaction: my own one where I may write, or (owner of the notebook) one of
    -- a person who is or was in it. (Before v0.14 the owner could save a row
    -- "written by" ANY account: he could fake the author of a reaction.)
    else
      (owner = auth.uid() and public.can_write(nb))
      or (coalesce(public.my_role(nb) = 'owner', false)
          and (exists (select 1 from public.members m where m.notebook_id = nb and m.user_id = owner)
               or exists (select 1 from public.items x
                          where x.user_id = owner and x.kind = k and x.id = item_id and x.notebook_id = nb)))
  end
$$;

-- Has this reaction been shared with MY e-mail?
create or replace function public.shared_with_me(exp text, owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.reaction_shares
                 where experiment_id = exp and owner_id = owner
                   and email = lower(auth.jwt() ->> 'email'))
$$;

-- May I share this reaction with someone outside? (its author, or the owner of its notebook)
create or replace function public.can_share(exp text, owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.items i
                 where i.kind = 'experiment' and i.id = exp and i.user_id = owner and not i.deleted
                   and (owner = auth.uid() or public.my_role(i.notebook_id) = 'owner'))
$$;

-- Is this reaction PUBLIC? = "Done", not deleted, in a notebook whose owner
-- made it public (notebook data: "visibility": "public"), and WRITTEN BY
-- THAT OWNER: in a shared notebook made public, the reactions of the other
-- members stay private (nobody publishes the work of someone else).
create or replace function public.is_public_reaction(exp text, owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.items i
    join public.items n on n.kind = 'notebook' and n.id = i.notebook_id and n.user_id = i.user_id
                       and not n.deleted and n.data ->> 'visibility' = 'public'
    where i.kind = 'experiment' and i.id = exp and i.user_id = owner
      and not i.deleted and i.data ->> 'status' = 'done')
$$;

-- Is this file ("<folder>/<file id>") a spectrum or photo of a public reaction?
-- (Papers, i.e. PDFs of articles, are never public: copyright.)
create or replace function public.public_file(folder text, file text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.items i, jsonb_array_elements(i.data -> 'attachments') a
    where i.kind = 'experiment' and i.user_id::text = folder
      and a ->> 'id' = file and coalesce(a ->> 'category', '') <> 'paper'
      and public.is_public_reaction(i.id, i.user_id))
$$;

-- Share a notebook: its owner becomes the first member (role "owner")
create or replace function public.share_notebook(nb text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.items
                 where kind = 'notebook' and id = nb and user_id = auth.uid() and not deleted) then
    raise exception 'Only the owner of a notebook can share it (synchronise it first)';
  end if;
  insert into public.members (notebook_id, user_id, email, role)
  values (nb, auth.uid(), auth.jwt() ->> 'email', 'owner')
  on conflict (notebook_id, user_id) do nothing;
end $$;

-- Accept an invitation sent to MY e-mail
create or replace function public.accept_invitation(nb text) returns void
language plpgsql security definer set search_path = public as $$
declare
  invitation public.invitations;
begin
  select * into invitation from public.invitations
  where notebook_id = nb and email = lower(auth.jwt() ->> 'email');
  if not found then
    raise exception 'Invitation not found';
  end if;
  insert into public.members as m (notebook_id, user_id, email, role)
  values (nb, auth.uid(), invitation.email, invitation.role)
  on conflict (notebook_id, user_id) do update set role = excluded.role
    where m.role <> 'owner'; -- the owner never becomes less than owner
  delete from public.invitations where notebook_id = nb and email = invitation.email;
end $$;

-- Only signed-in users may call these functions (visitors without an account may not)
revoke execute on function
  public.my_role(text), public.is_shared(text), public.can_write(text),
  public.may_save(text, text, uuid, text),
  public.shared_with_me(text, uuid), public.can_share(text, uuid),
  public.is_public_reaction(text, uuid), public.public_file(text, text),
  public.share_notebook(text), public.accept_invitation(text)
from public, anon;
grant execute on function
  public.my_role(text), public.is_shared(text), public.can_write(text),
  public.may_save(text, text, uuid, text),
  public.shared_with_me(text, uuid), public.can_share(text, uuid),
  public.is_public_reaction(text, uuid), public.public_file(text, text),
  public.share_notebook(text), public.accept_invitation(text)
to authenticated;


-- 6. RULES OF "items" (they replace "items: own rows") -----------------
drop policy if exists "items: own rows" on public.items;

-- Read: the rows of the notebooks I am in, my own rows that are not in a
-- shared notebook, and the single reactions shared with my e-mail
drop policy if exists "items: read" on public.items;
create policy "items: read" on public.items
  for select to authenticated
  using (public.my_role(notebook_id) is not null
         or (user_id = auth.uid() and not public.is_shared(notebook_id))
         or (kind = 'experiment' and public.shared_with_me(id, user_id)));

drop policy if exists "items: add" on public.items;
create policy "items: add" on public.items
  for insert to authenticated
  with check (public.may_save(kind, id, user_id,
    case when kind = 'notebook' then id else data->>'notebookId' end));

drop policy if exists "items: change" on public.items;
create policy "items: change" on public.items
  for update to authenticated
  using (user_id = auth.uid() or public.my_role(notebook_id) = 'owner')
  with check (public.may_save(kind, id, user_id,
    case when kind = 'notebook' then id else data->>'notebookId' end));

drop policy if exists "items: remove" on public.items;
create policy "items: remove" on public.items
  for delete to authenticated
  using (user_id = auth.uid());


-- 7. RULES OF "members", "invitations" and "comments" -------------------
grant select, delete on public.members to authenticated;
grant update (role) on public.members to authenticated;     -- only the role can be changed
grant select, insert, delete on public.invitations to authenticated;
grant select, insert, delete on public.comments to authenticated;
grant update (resolved) on public.comments to authenticated; -- only "resolved" can be changed
revoke all on public.members, public.invitations, public.comments from anon;

alter table public.members enable row level security;
alter table public.invitations enable row level security;
alter table public.comments enable row level security;

-- MEMBERS: everybody in the notebook sees the list; the owner changes roles
-- and removes people; anybody (except the owner) can leave.
-- (People are only added by the functions share_notebook and accept_invitation.)
drop policy if exists "members: read" on public.members;
create policy "members: read" on public.members
  for select to authenticated
  using (public.my_role(notebook_id) is not null);

drop policy if exists "members: change role" on public.members;
create policy "members: change role" on public.members
  for update to authenticated
  using (public.my_role(notebook_id) = 'owner' and role <> 'owner')
  with check (role in ('member', 'reader'));

drop policy if exists "members: remove" on public.members;
create policy "members: remove" on public.members
  for delete to authenticated
  using (role <> 'owner' and (public.my_role(notebook_id) = 'owner' or user_id = auth.uid()));

-- INVITATIONS: the owner sends and cancels them; the invited person sees
-- them and can reject them (accepting is done with accept_invitation).
drop policy if exists "invitations: read" on public.invitations;
create policy "invitations: read" on public.invitations
  for select to authenticated
  using (public.my_role(notebook_id) = 'owner' or email = lower(auth.jwt() ->> 'email'));

drop policy if exists "invitations: send" on public.invitations;
create policy "invitations: send" on public.invitations
  for insert to authenticated
  with check (public.my_role(notebook_id) = 'owner'
              -- the sender is really me (nobody can sign an invitation with another e-mail)
              and invited_by is not distinct from (auth.jwt() ->> 'email'));

drop policy if exists "invitations: remove" on public.invitations;
create policy "invitations: remove" on public.invitations
  for delete to authenticated
  using (public.my_role(notebook_id) = 'owner' or email = lower(auth.jwt() ->> 'email'));

-- COMMENTS: everybody in the notebook (also readers) reads and writes them.
-- The author of the reaction and the owner of the notebook mark them as resolved.
drop policy if exists "comments: read" on public.comments;
create policy "comments: read" on public.comments
  for select to authenticated
  using (public.my_role(notebook_id) is not null);

drop policy if exists "comments: write" on public.comments;
create policy "comments: write" on public.comments
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and email is not distinct from (auth.jwt() ->> 'email')
    and public.my_role(comments.notebook_id) is not null
    and exists (select 1 from public.items i
                where i.kind = 'experiment' and i.id = comments.experiment_id
                  and i.notebook_id = comments.notebook_id));

drop policy if exists "comments: resolve" on public.comments;
create policy "comments: resolve" on public.comments
  for update to authenticated
  using (
    public.my_role(comments.notebook_id) = 'owner'
    or exists (select 1 from public.items i
               where i.kind = 'experiment' and i.id = comments.experiment_id
                 and i.notebook_id = comments.notebook_id    -- (that same reaction, not one with the same id elsewhere)
                 and i.user_id = auth.uid()));

drop policy if exists "comments: delete own" on public.comments;
create policy "comments: delete own" on public.comments
  for delete to authenticated
  using (user_id = auth.uid());

-- REACTION SHARED WITH SOMEONE OUTSIDE: its author (or the owner of the
-- notebook) shares it and stops sharing it; the person who receives it
-- sees it and can remove it from his/her list.
grant select, insert, delete on public.reaction_shares to authenticated;
revoke all on public.reaction_shares from anon;
alter table public.reaction_shares enable row level security;

drop policy if exists "reaction shares: read" on public.reaction_shares;
create policy "reaction shares: read" on public.reaction_shares
  for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') or public.can_share(experiment_id, owner_id));

drop policy if exists "reaction shares: add" on public.reaction_shares;
create policy "reaction shares: add" on public.reaction_shares
  for insert to authenticated
  with check (public.can_share(experiment_id, owner_id)
              and shared_by is not distinct from (auth.jwt() ->> 'email')); -- (no fake sender)

drop policy if exists "reaction shares: remove" on public.reaction_shares;
create policy "reaction shares: remove" on public.reaction_shares
  for delete to authenticated
  using (email = lower(auth.jwt() ->> 'email') or public.can_share(experiment_id, owner_id));

-- REPRODUCIBILITY REPORTS: whoever can see a reaction can read its reports
-- and, if it is not his/her own reaction, add one (never anonymous: the
-- account and e-mail are saved). The author of the reaction can answer.
grant insert, delete on public.reports to authenticated;
grant update (reply, replied_at) on public.reports to authenticated; -- only the answer
-- Reading: every column EXCEPT the e-mail (reports of public reactions are
-- seen by strangers: they see the public name of the profile instead).
revoke select on public.reports from authenticated;
grant select (id, experiment_id, author_id, user_id, outcome, yield_percent,
              notes, reply, replied_at, created_at) on public.reports to authenticated;
revoke all on public.reports from anon;
alter table public.reports enable row level security;

-- (The subquery reads "items" with MY rules: it only finds reactions I can see.)
drop policy if exists "reports: read" on public.reports;
create policy "reports: read" on public.reports
  for select to authenticated
  using (public.is_public_reaction(experiment_id, author_id)
         or exists (select 1 from public.items i
                    where i.kind = 'experiment' and i.id = reports.experiment_id
                      and i.user_id = reports.author_id));

-- (The e-mail is filled in by the server itself: column default above.)
drop policy if exists "reports: add" on public.reports;
create policy "reports: add" on public.reports
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and author_id <> auth.uid()           -- nobody reports on his/her own reaction
    and reply is null and replied_at is null
    and (public.is_public_reaction(experiment_id, author_id)
         or exists (select 1 from public.items i
                    where i.kind = 'experiment' and i.id = reports.experiment_id
                      and i.user_id = reports.author_id and not i.deleted)));

drop policy if exists "reports: answer" on public.reports;
create policy "reports: answer" on public.reports
  for update to authenticated
  using (author_id = auth.uid());

drop policy if exists "reports: delete own" on public.reports;
create policy "reports: delete own" on public.reports
  for delete to authenticated
  using (user_id = auth.uid());


-- 8. FILES of shared reactions ---------------------------------------
-- They stay in the folder of the author of the reaction ("<author id>/<file id>").
-- Read: my folder, or a file listed in a reaction I can see (of that same author).
drop policy if exists "files: read own" on storage.objects;
drop policy if exists "files: read" on storage.objects;
create policy "files: read" on storage.objects
  for select to authenticated
  using (bucket_id = 'files' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.items i
               where i.kind = 'experiment' and not i.deleted
                 and i.user_id::text = (storage.foldername(name))[1]
                 and i.data -> 'attachments' @> jsonb_build_array(jsonb_build_object('id', storage.filename(name))))
    -- spectra and photos of PUBLIC reactions (not the papers)
    or public.public_file((storage.foldername(name))[1], storage.filename(name))));

-- Upload: my folder, or (owner of the notebook) the folder of the author of a reaction of it
drop policy if exists "files: upload own" on storage.objects;
drop policy if exists "files: upload" on storage.objects;
create policy "files: upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'files' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.items i
               where i.kind = 'experiment'
                 and i.user_id::text = (storage.foldername(name))[1]
                 and public.my_role(i.notebook_id) = 'owner'
                 and i.data -> 'attachments' @> jsonb_build_array(jsonb_build_object('id', storage.filename(name))))));

drop policy if exists "files: update own" on storage.objects;
drop policy if exists "files: update" on storage.objects;
create policy "files: update" on storage.objects
  for update to authenticated
  using (bucket_id = 'files' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.items i
               where i.kind = 'experiment'
                 and i.user_id::text = (storage.foldername(name))[1]
                 and public.my_role(i.notebook_id) = 'owner'
                 and i.data -> 'attachments' @> jsonb_build_array(jsonb_build_object('id', storage.filename(name))))));

-- Delete: only in my own folder ("files: delete own" from supabase-setup.sql stays)


-- 9. PUBLIC NOTEBOOKS AND "DISCOVER" ---------------------------------
-- The owner of a notebook can make it public (in the app: edit the notebook).
-- Then its reactions marked "Done" can be found in "Discover" by any
-- researcher WITH AN ACCOUNT, with their spectra and photos (never the
-- papers, never e-mails). They can repeat them and send reports.

-- Public profile: the name (and institution) that strangers see instead of the e-mail
create table if not exists public.profiles (
  user_id      uuid        primary key default auth.uid() references auth.users on delete cascade,
  display_name text        not null check (char_length(btrim(display_name)) between 2 and 80),
  institution  text        check (char_length(institution) <= 120),
  updated_at   timestamptz not null default now()
);

-- VERIFIED DOMAIN (v0.14): anybody can call himself "Prof. X", but the domain
-- of the CONFIRMED e-mail (e.g. "dtu.dk") is written by the server, never by
-- the person, and shown next to the name (the e-mail itself is not shown).
-- Free e-mail services (gmail…) say nothing about the person: no domain.
alter table public.profiles add column if not exists email_domain text;

create or replace function public.profile_domain() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  domain text;
begin
  select lower(split_part(email, '@', 2)) into domain
  from auth.users where id = new.user_id and email_confirmed_at is not null;
  if domain = any (array['gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.es', 'outlook.com',
                         'outlook.es', 'live.com', 'msn.com', 'yahoo.com', 'yahoo.es', 'icloud.com',
                         'me.com', 'mac.com', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.de',
                         'gmx.net', 'aol.com', 'mail.com', 'yandex.com', 'zoho.com', 'qq.com', '163.com']) then
    domain := null;
  end if;
  new.email_domain := domain;
  return new;
end $$;
revoke execute on function public.profile_domain() from public, anon, authenticated;

drop trigger if exists profiles_domain on public.profiles;
create trigger profiles_domain before insert or update on public.profiles
  for each row execute function public.profile_domain();
update public.profiles set updated_at = updated_at; -- fills in the domain of the profiles already there

-- The person writes only name and institution (not the domain)
revoke all on public.profiles from anon, authenticated;
grant select, delete on public.profiles to authenticated;
grant insert (user_id, display_name, institution, updated_at) on public.profiles to authenticated;
grant update (user_id, display_name, institution, updated_at) on public.profiles to authenticated;
alter table public.profiles enable row level security;

drop policy if exists "profiles: read" on public.profiles;
create policy "profiles: read" on public.profiles
  for select to authenticated using (true);           -- public names: everybody with an account

drop policy if exists "profiles: own" on public.profiles;
create policy "profiles: own" on public.profiles
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- MODERATION OF "DISCOVER" (v0.22) ----------------------------------
-- Anybody with an account may REPORT a public reaction, or a person (their
-- public profile and all their public reactions). Reports are read ONLY by
-- you, the manager, in Supabase → Table editor → "flags" (or the summary
-- "moderation_queue"); the person reported never learns who reported them.
--
-- WHAT HAPPENS BY ITSELF: something reported by 3 different people is
-- hidden from Discover until you look at it (it is not deleted).
--
-- WHAT YOU DO: in the table "flags", write in the column "verdict" of any
-- report of that reaction or person:
--     hide → hidden from Discover for good (whatever the number of reports)
--     keep → you looked and it is fine: it comes back, and new reports
--            do not hide it again (to hide it later, write "hide")
-- Nothing is ever deleted from the notebook of its owner.

create table if not exists public.flags (
  id            bigint      generated always as identity primary key,
  created_at    timestamptz not null default now(),
  user_id       uuid        not null default auth.uid() references auth.users on delete cascade, -- who reports
  owner_id      uuid        not null references auth.users on delete cascade,                    -- whose content
  experiment_id text        not null default '',  -- the reaction; '' = the person as a whole
  reason        text        not null check (reason in ('spam', 'offensive', 'dangerous', 'copyright', 'personal', 'other')),
  message       text        check (char_length(message) <= 1000),
  verdict       text        check (verdict in ('hide', 'keep')),  -- written only by you, in Supabase
  unique (user_id, owner_id, experiment_id)       -- one report per person and thing
);

-- From the app: only WRITE (and only these columns: not "verdict", not
-- somebody else's "user_id"). Nobody reads them from the app.
revoke all on public.flags from anon, authenticated;
grant insert (owner_id, experiment_id, reason, message) on public.flags to authenticated;
alter table public.flags enable row level security;

drop policy if exists "flags: report" on public.flags;
create policy "flags: report" on public.flags
  for insert to authenticated
  with check (
    user_id = auth.uid() and owner_id <> auth.uid()          -- nobody reports himself
    and (
      (experiment_id <> '' and public.is_public_reaction(experiment_id, owner_id))  -- a public reaction
      or (experiment_id = '' and exists (select 1 from public.profiles p where p.user_id = owner_id))  -- a person
    ));

-- Is this reaction hidden from Discover? (the reaction itself, or its author)
create or replace function public.is_hidden(exp text, owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.flags f
    where f.owner_id = owner and f.experiment_id in (exp, '')
    group by f.experiment_id
    having bool_or(f.verdict = 'hide')
        or (not coalesce(bool_or(f.verdict = 'keep'), false)
            and count(*) filter (where f.verdict is null) >= 3)   -- ← the "3 people" of above
  )
$$;
revoke execute on function public.is_hidden(text, uuid) from public, anon, authenticated;

-- Summary for you: one line per reaction or person reported, the newest
-- first. Only visible in the Supabase panel (not from the app).
create or replace view public.moderation_queue as
  select f.owner_id, p.display_name as author, f.experiment_id,
         (select i.data ->> 'title' from public.items i
           where i.kind = 'experiment' and i.id = f.experiment_id and i.user_id = f.owner_id) as reaction,
         count(*) as reports,
         string_agg(distinct f.reason, ', ') as reasons,
         max(f.verdict) as verdict,
         public.is_hidden(coalesce(nullif(f.experiment_id, ''), '-'), f.owner_id) as hidden_now,
         max(f.created_at) as last_report
  from public.flags f
  left join public.profiles p on p.user_id = f.owner_id
  group by f.owner_id, p.display_name, f.experiment_id
  order by max(f.created_at) desc;
revoke all on public.moderation_queue from anon, authenticated;

-- Search of public reactions. "search" looks in code, title, tags, procedure,
-- compounds (name and SMILES) and the public name / institution of the author.
-- "author" (optional) = only the reactions of that person.
-- What comes out has NO e-mails and NO papers.
-- (v0.14 added "author_domain": the function is dropped first because its
-- columns changed, which "create or replace" cannot do)
drop function if exists public.discover(text, uuid, int);
create or replace function public.discover(search text default '', author uuid default null, max_rows int default 60)
returns table (experiment_id text, owner_id uuid, data jsonb, author_name text, institution text,
               author_domain text, reproduced int, partial int, failed int, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select i.id, i.user_id,
    jsonb_set(i.data - 'ownerEmail' - 'sharedBy' - 'history', '{attachments}',
      coalesce(jsonb_path_query_array(i.data -> 'attachments', '$[*] ? (@.category != "paper")'), '[]'::jsonb)),
    p.display_name, p.institution, p.email_domain,
    (select count(*) from public.reports r where r.experiment_id = i.id and r.author_id = i.user_id and r.outcome = 'reproduced')::int,
    (select count(*) from public.reports r where r.experiment_id = i.id and r.author_id = i.user_id and r.outcome = 'partial')::int,
    (select count(*) from public.reports r where r.experiment_id = i.id and r.author_id = i.user_id and r.outcome = 'failed')::int,
    i.updated_at
  from public.items i
  join public.items n on n.kind = 'notebook' and n.id = i.notebook_id and n.user_id = i.user_id
                     and not n.deleted and n.data ->> 'visibility' = 'public'
  left join public.profiles p on p.user_id = i.user_id
  where auth.uid() is not null                       -- only with an account
    and i.kind = 'experiment' and not i.deleted and i.data ->> 'status' = 'done'
    and (author is null or i.user_id = author)
    and not public.is_hidden(i.id, i.user_id)          -- (v0.22) moderation
    and (coalesce(btrim(search), '') = '' or position(lower(btrim(search)) in lower(concat_ws(' ',
          i.data ->> 'code', i.data ->> 'title', i.data ->> 'tags', i.data ->> 'procedure',
          p.display_name, p.institution,
          (select string_agg(concat_ws(' ', c ->> 'name', c ->> 'smiles'), ' ')
           from jsonb_array_elements(coalesce(i.data -> 'components', '[]'::jsonb)) c)))) > 0)
  order by i.updated_at desc
  limit least(greatest(max_rows, 1), 200)
$$;

-- Rating of a researcher, calculated from the reports on his/her PUBLIC
-- reactions (nobody can give stars: only real repetitions count).
create or replace function public.user_stats(uid uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'reactions', (select count(*) from public.items i
                  where i.kind = 'experiment' and i.user_id = uid and not i.deleted
                    and i.data ->> 'status' = 'done' and public.is_public_reaction(i.id, uid)),
    'tested',     (select count(distinct r.experiment_id) from public.reports r
                   where r.author_id = uid and public.is_public_reaction(r.experiment_id, uid)),
    'reproduced', (select count(*) from public.reports r
                   where r.author_id = uid and r.outcome = 'reproduced' and public.is_public_reaction(r.experiment_id, uid)),
    'partial',    (select count(*) from public.reports r
                   where r.author_id = uid and r.outcome = 'partial' and public.is_public_reaction(r.experiment_id, uid)),
    'failed',     (select count(*) from public.reports r
                   where r.author_id = uid and r.outcome = 'failed' and public.is_public_reaction(r.experiment_id, uid)))
  where auth.uid() is not null
$$;

revoke execute on function public.discover(text, uuid, int), public.user_stats(uuid) from public, anon;
grant execute on function public.discover(text, uuid, int), public.user_stats(uuid) to authenticated;


-- 10. LIMITS AGAINST ABUSE (v0.14) -----------------------------------
-- The app is open to anybody with an account: these limits stop one person
-- (or a program) from filling the project, which the manager pays for, or
-- from flooding the others with reports or comments. A normal researcher
-- never reaches them. To change a number, change it here and run the file again.

-- Size of one notebook or reaction (the text of all its data): 2 MB.
-- Files (spectra, photos) are not counted here: they go to the storage.
-- ("not valid" = only new and changed rows are checked)
alter table public.items drop constraint if exists items_data_size;
alter table public.items add constraint items_data_size
  check (octet_length(data::text) <= 2000000) not valid;

-- Short texts that other people see
alter table public.invitations drop constraint if exists invitations_name_size;
alter table public.invitations add constraint invitations_name_size
  check (char_length(notebook_name) <= 200) not valid;
alter table public.reaction_shares drop constraint if exists reaction_shares_title_size;
alter table public.reaction_shares add constraint reaction_shares_title_size
  check (char_length(title) <= 300) not valid;

-- At most 50 000 notebooks + reactions per account (a whole career fits)
create or replace function public.items_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.items where user_id = new.user_id and kind = new.kind and id = new.id)
     and (select count(*) from public.items where user_id = new.user_id) >= 50000 then
    raise exception 'limit reached: 50000 notebooks and reactions per account';
  end if;
  return new;
end $$;
revoke execute on function public.items_limit() from public, anon, authenticated;
drop trigger if exists items_limit on public.items;
create trigger items_limit before insert on public.items
  for each row execute function public.items_limit();

-- At most N new rows per person and DAY in a table.
-- Arguments: the limit, the column with the person, and whether that column
-- holds the account id ('uid') or the e-mail ('email').
create or replace function public.daily_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  maximum int := tg_argv[0]::int;
  who text := case when tg_argv[2] = 'email' then lower(auth.jwt() ->> 'email') else auth.uid()::text end;
  recent int;
begin
  execute format('select count(*) from %I.%I where lower(%I::text) = $1 and created_at > now() - interval ''1 day''',
                 tg_table_schema, tg_table_name, tg_argv[1])
    into recent using who;
  if recent >= maximum then
    raise exception 'daily limit reached (% per day)', maximum;
  end if;
  return new;
end $$;
revoke execute on function public.daily_limit() from public, anon, authenticated;

drop trigger if exists reports_daily on public.reports;
create trigger reports_daily before insert on public.reports
  for each row execute function public.daily_limit('20', 'user_id', 'uid');
drop trigger if exists flags_daily on public.flags;            -- (v0.22) reports of content
create trigger flags_daily before insert on public.flags
  for each row execute function public.daily_limit('20', 'user_id', 'uid');
drop trigger if exists comments_daily on public.comments;
create trigger comments_daily before insert on public.comments
  for each row execute function public.daily_limit('200', 'user_id', 'uid');
drop trigger if exists reaction_shares_daily on public.reaction_shares;
create trigger reaction_shares_daily before insert on public.reaction_shares
  for each row execute function public.daily_limit('100', 'shared_by', 'email');
drop trigger if exists invitations_daily on public.invitations;
create trigger invitations_daily before insert on public.invitations
  for each row execute function public.daily_limit('100', 'invited_by', 'email');

-- Files: at most 50 MB each (e.g. a zipped folder of NMR data)
update storage.buckets set file_size_limit = 50 * 1024 * 1024 where id = 'files';
