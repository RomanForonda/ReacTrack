# ⚗️ ReacTrack

A simple, mobile-friendly electronic lab notebook for organic chemistry.
Available in **English and Spanish** (⚙️ Settings, at the bottom of the side bar).

Live version: https://romanforonda.github.io/ReacTrack/

## How to open it

- **Best: the web address** above. On the phone, install it as an app
  (⚙️ → “Install app”, or on iPhone: Share → “Add to Home Screen”): it then
  opens **without internet** too.
- Or double-click `index.html`. Almost everything works, but the
  **substructure search**, the **structure editor** and the **offline mode**
  need the web address (browsers block them for files opened from the disk).

> ⚠️ **Without an account, data is saved only in that browser, on that device.**
> If you clear the browser data, it is lost. Sign in to sync it (see
> “Cloud sync” below), or use **“Export full backup”** often.

## What it does

- **Notebooks**, one per project, each with its own code prefix (e.g. `LIG-001`).
  Filter the list by **status** or **tag**, and sort it by date or code..
- **Reactions** with general data, **tags**, a **reaction scheme** drawn from SMILES,
  conditions, procedure, purification and notes.
- **Reagents and solvents table**: one row per compound with MW, **purity (%)**,
  mass, mmol, eq, volume, density, **concentration** (reagents in solution, e.g.
  n-BuLi 2.5 M) and **role** (reactant, **base**, catalyst, solvent, product).
  Type one of mass, mmol, eq or mL and the rest is calculated. A compound can
  be added by its name or by its **CAS number**.
  Products show their **yield** and the
  theoretical mass. ✎ opens a **structure editor** to draw with the finger.
- **PubChem**: name suggestions, and MW, formula, SMILES and **GHS hazard pictograms**.
- **Characterization**: spectra and analysis files (NMR, IR, MS, HPLC, ChemDraw…);
  raw NMR folders (TopSpin, VnmrJ) are packed into a `.zip`.
- **Papers (PDF) and photos** attached to each reaction.
- **Synthetic route**: reactions are linked when the product of one is a reactant of
  another. “Use the product in a new reaction” starts the next step.
- **Timers** with alarm (sound, vibration, notification) and an **“Insert time”**
  button that writes `[14:35]` in the procedure.
- **Print / PDF** of a reaction, **Supporting Information** (PDF or Word) of the
  search results, and **vial labels** with a **QR code** that opens the reaction.
- **Search** across all notebooks, also **by substructure** (SMILES or SMARTS,
  or drawn), in any compound, only reactants or only products.
- **Duplicate**, **closed reactions** with history, **full backup**.
- **Dark mode** and **sync between devices** with an account.
- **Shared notebooks** for the group: owner, member (edits only their own
  reactions) and reader; **comments** on any reaction to point out mistakes.
- **Share one reaction** (read only) with someone outside the group, and
  **reproducibility reports**: whoever repeats a reaction says if it worked.
- **Discover**: public notebooks whose finished reactions other researchers can
  find, repeat and rate (public profile, never the e-mail).
- **Automatic product**: write the name of the reaction (Suzuki, amide coupling,
  reductive amination…) and the app draws the product from the reactants.
- **Inventory**: the reagents you have (name, CAS, structure, amount, place),
  with filters by number of carbons, sp³/sp²/sp carbons and functional groups.
  With an account it is the same on the computer and on the phone.
- **Send feedback**: report a problem or ask for something from inside the app.
- **Privacy**: a plain note in ⚙️ Settings saying what is kept, where and who
  sees it, and a button to **erase the account and all its data**.
- **Group inventory**: besides your own, one inventory per shared notebook.
  Everybody in the group writes it down (a reader only looks), so whoever
  takes the last 20 mL says so. Each bottle can warn when it is **running
  out**, and a reaction can **subtract what it used** from the inventory.

## Version history

- **v0.1** – Experiments, reagents with calculations, yield, backups.
- **v0.2** – Solvents, conditions and automatic data from PubChem.
- **v0.3** – Logo, tabs, papers (PDF) and photos.
- **v0.4** – Reaction scheme with structures, several products, MW from SMILES.
- **v0.5** – Main menu, notebooks per project, global search, schemes on the cards.
- **v0.6** – Single compounds table with roles, purification, GHS safety,
  duplicate, closed reactions and full backup.
- **v0.7** – Code translated to English; app in **English or Spanish**.
- **v0.8** – Characterization tab (spectra and data); clearer main menu.
- **v0.9** – Reagents in solution, purity and stoichiometry; installable app that
  works offline (PWA); timers; insert time; print / PDF, SI and vial labels with QR;
  synthetic route; tags and filters; dark mode; structure editor (JSME);
  substructure search (RDKit); sync between devices (Supabase).
- **v0.10** – New look: side bar with notebooks and recent reactions (slides in
  with ☰ on the phone), clean white design with blue accents, rounded buttons.
  Compounds table: titles on every row, **limiting reagent** button instead of
  typing the scale, **final concentration** for solvents; purity and
  stoichiometry fields removed.
- **v0.11** – **Shared notebooks** with roles (owner, member, reader), invitations
  by e-mail, author shown on each reaction, someone else's reactions read only,
  and **comments** that the author marks as resolved.
- **v0.12** – The owner chooses what happens to the reactions of someone who
  leaves (stay in the group, or also a copy for that person). **Share one
  reaction** read only by e-mail (it appears under **Shared with me**), and
  **reproducibility reports** (✔ / ~ / ✖, yield and notes; the author can answer).
- **v0.13** – **Discover**: a notebook can be **public**; its reactions marked
  “Done” can be found by any researcher with an account, who can repeat them and
  send a reproducibility report. **Public profile** (name and institution, never
  the e-mail) and a **rating** of each researcher computed from those reports.
- **v0.14** – Robustness: nothing typed or synchronised is lost. Draft recovered if
  the app closes before saving; the phone's “back” asks first; a reaction changed
  on two devices at once keeps both versions (“conflict” copy) instead of
  trusting the device clocks; deletions made during a sync are no longer lost;
  an old backup does not overwrite newer work; damaged saved data no longer stops
  the app from opening. Faster lists (schemes drawn when seen), one
  reproducibility report per person, updates arrive at the first opening,
  keyboard access to the cards, alarms that sound on the iPhone.
  Security for an app open to everybody: verified e-mail domain next to public
  names (“✔ dtu.dk”), only your own reactions are published from a public shared
  notebook, nobody can fake the author or the sender, daily limits and maximum
  sizes against abuse, a security policy (CSP) that blocks injected code, and
  automatic tests in `tests/`.
- **v0.15** – Look: on the phone, a bottom bar (Notebook · Notebooks · Search ·
  Discover) within reach of the thumb, and the reagent table shown as one small
  card per compound (no more swiping sideways to see mass, mmol and eq). The
  Save bar stays at the bottom of the screen while editing. Reaction cards show
  their status with a coloured line (grey planned, orange running, green done,
  red failed).
- **v0.16** – A simpler editor, made for the phone. Each section (general data,
  scheme, reagents, conditions…) **folds** by tapping its title: folded, it
  shows only a short summary, and the app remembers which ones you keep folded.
  On the phone each compound card also folds to one line (name and amounts).
  Status is chosen with four coloured buttons. The bottom bar has only **Save**,
  a note saying whether there are unsaved changes, and a **⋯** menu with the
  other actions (Delete last, in red). Help texts are behind a small **?**.
  Numbers accept a **decimal comma** (`1,5`). New setting: **show or hide the
  hazard pictograms (GHS)** in the whole app and in the printed report.
- **v0.17** – Line icons everywhere instead of emojis. The cloud no longer stays
  red after a short loss of connection (it tries again by itself; tapping a red
  cloud says what went wrong). Timers: **end of reaction**, **1 h** or **any
  time** you type (`45 min`, `1h30`, `1:30`, `2 d`…). The editor tabs stay
  visible at the top while scrolling. **Captions** below each photo (TLC,
  setup, reaction after 1 h…).
- **v0.18** – A short **welcome screen** with the logo when the app opens
  (it can be switched off in ⚙️). Compounds can be added by typing their
  **CAS number** (64-17-5): the app checks it and writes the name by itself.
  In the compounds table, a new role **Base** and a **Purity (%)** column
  (100 % unless you say otherwise): at 70 % the app tells you to weigh more.
  **Automatic product**: write which reaction it is (Suzuki, amide coupling,
  reductive amination… 33 of them) and the app draws the product from the
  reactants, with its formula, its MW and its name if PubChem knows it.
  New **Inventory** section: the reagents you have, with CAS, structure,
  amount and place, and filters by **number of carbons**, by **sp³/sp²/sp
  carbons** and by **functional groups** (with or without each one). And a
  **Send feedback** button (⚙️ Settings, and the ⋯ menu of a reaction) to
  report a problem without leaving the app.
- **v0.18.1** – A CAS number is now looked up **while you type it** (no need to
  leave the field), and the field says **Compound (name/CAS)**. New **logo and
  icon**: square (it was slightly squashed), sharper, and with much more
  contrast on the blue background — white hexagon, blue lines, the last one
  shorter, like a written page. More room under the logo of the side bar, and
  the **“?”** of the reaction type no longer lands on the little arrow that
  folds the section.
- **v0.19** – The **inventory** now travels with the account: the same reagents
  on the computer and on the phone. In ⚙️ Settings, a new **Privacy and data**
  group: a note in plain words about what is kept, where (a server in the
  European Union), who can see it and what is sent to PubChem, and a button
  **“Delete my account and my data”** that really erases everything from the
  cloud (it offers a backup first and asks you to type your e-mail).
- **v0.20** – The inventory can now be **of the group**: besides “Mine (only
  me)” there is one inventory per shared notebook, and everybody in it writes
  it down, not only whoever bought the bottle (a reader only looks). Each
  bottle can say **“warn me below …”**, and the ones that are running out are
  shown with a notice that works as a filter. In the ⋯ menu of a reaction,
  **“Subtract from inventory”** takes out of each bottle what that reaction
  used (mg → g, mL → L), finding it by CAS number, name or structure.
  And every empty list (notebook, inventory, search) now has an **empty
  screen** that says what that place is for and offers the button that fills
  it, instead of one grey line.
- **v0.21** – **Where to keep each bottle**: from the CAS number or the name,
  the app asks PubChem for the GHS codes and the storage conditions and
  recommends a place (fridge, freezer, dry place, under inert gas,
  moisture-sensitive, flammables cabinet, corrosives, locked cabinet…; the
  rules are in `storage-advice.js`). The **structure** is drawn on the right
  of each entry and in its window. And the inventory has **four views**, like
  the file explorer of Windows: narrow rows, wide rows, grid and details
  (a table); the one chosen is remembered.
- **v0.22** – Ready for people you do not know. A **captcha** against robots
  on “Sign in” and “Create account” (Cloudflare Turnstile, invisible for most
  people; off until it is set up, see “Captcha” below). A **privacy policy**
  of its own (`privacy.html`, Spanish and English), linked from Settings and
  from the sign-up panel. **Moderation in Discover**: a small flag on each
  card to report a reaction, and “Report this person” / “Block” in the box of
  a researcher. Something reported by 3 people is hidden until the manager
  looks at it; blocking hides a person only for you (undo in Settings).

## Cloud sync (one-time setup)

Sync uses [Supabase](https://supabase.com) (free plan is enough to start).
Whoever manages the app does this **once**:

1. Create an account at supabase.com and a **New project** (choose an EU region).
2. **SQL Editor → New query**: paste all of `supabase-setup.sql` and press **Run**.
   It creates the table, the rule that each user only sees their own data,
   and the private storage for files.
3. **Project Settings → API**: copy the **Project URL** and the **anon public** key
   into `config.js`. *Never* paste the `service_role` key: that one is secret.
4. **Authentication → URL Configuration**: set *Site URL* to
   `https://romanforonda.github.io/ReacTrack/` (the confirmation e-mails link there).
5. Upload the changes (commit + push). In the app: ⚙️ → **Create account**.

How it works: each device keeps its own copy and works offline; when there is
connection, changes are sent and received (after saving, every 5 minutes, or with
the ☁️ button). If the same reaction was changed on two devices, the most recent
change wins. Files are downloaded to a device the first time they are opened there.

### Shared notebooks (one more step)

6. **SQL Editor → New query**: paste all of `supabase-sharing.sql` and press **Run**
   (after `supabase-setup.sql`). It adds the members, invitations and comments,
   and the rules of each role. Until it is run, the app works as before and the
   **Share** button says that sharing is not set up yet.

How it works:

- In a notebook: **Share** → write the e-mail of a colleague and choose
  **Member** or **Reader**. The colleague needs a ReacTrack account with that
  e-mail; the invitation appears in their side bar (**Accept** / **Reject**).
- **Owner**: sees and edits everything, invites, changes roles, removes people.
  **Member**: sees everything, creates reactions, edits only their own.
  **Reader**: only sees. **Everybody can comment** (comments need internet).
- The rules are checked by Supabase, not only by the app: a member cannot change
  someone else's reaction even with a modified app.
- A reaction created in a shared notebook **belongs to the notebook**: if someone
  leaves or is removed, their reactions stay there (like a paper notebook stays
  in the lab) and the notebook disappears from their devices. The owner can
  choose in **Share** that the person **also keeps a copy** of their own reactions.
  (The copy is made by the app of that person: it is a convenience, not a lock —
  anybody who can read a reaction can always copy it by hand.)
- **Share reaction** (in the editor): read only, by e-mail, for someone outside
  the notebook. It appears in their side bar under **Shared with me**; with
  **Duplicate** they copy it to one of their notebooks to repeat it.
- **Reproducibility**: under each reaction, whoever can see it and is not its
  author can send a report: ✔ it worked / ~ partly / ✖ it did not, with yield
  and notes. Reports are signed with the account; the author can answer.
  The cards show the summary (e.g. ✔ 2 · ✖ 1).
- If you ran an older `supabase-sharing.sql`, run the whole file again
  (it can be run as many times as needed).
- Supabase's own e-mail service only sends a few e-mails per hour, and only to
  the members of your Supabase team. For colleagues to create accounts, set up
  an e-mail provider (e.g. Brevo or Resend) in **Authentication → SMTP Settings**.

### Discover (public notebooks)

- When creating or editing a notebook, choose **Visibility: Private** (default)
  or **Public**. The reactions of a public notebook with status **Done** appear
  in **Discover** (menu, 🌐 icon) for **anyone with a ReacTrack account**.
- What is shown: the whole reaction, spectra and photos. **Never** the papers
  (PDF), the e-mails, nor the history of changes.
- **Public profile** (⚙️ Settings): the name and institution others see. Without
  it your public reactions appear as “Researcher without a public name”.
- Others cannot edit a public reaction: they **Duplicate** it into a notebook of
  their own, repeat it, and send a **reproducibility report**.
- **Rating** of a researcher (tap their name in Discover): how many of their
  public reactions were repeated by others and the % of success
  (✔ counts 1, ~ counts ½, ✖ counts 0). There are no stars: only real repetitions.
- Making a notebook private again removes its reactions from Discover at once
  (the reports already sent are kept).
- Needs the latest `supabase-sharing.sql` (run the whole file again).

### Security (v0.14)

The app is open to anybody with an account, so the cloud protects itself:

- **Verified domain**: next to a public name, the domain of the *confirmed*
  e-mail (e.g. “✔ dtu.dk”), written by the server, never by the person. Free
  e-mail services (gmail…) show none. The e-mail itself is never shown.
- From a **public shared notebook** only the reactions of its owner are
  published; the other members' work stays private.
- Nobody can **fake** the author of a reaction, nor the sender of an invitation
  or of a shared reaction.
- **Limits** (section 10 of `supabase-sharing.sql`, easy to change): 20 reports,
  200 comments, 100 shared reactions and 100 invitations per person and day;
  files up to 50 MB; reactions up to 2 MB of text; 50 000 items per account.
- A **security policy** (CSP, in `index.html`) only lets the page run its own
  code and talk to its Supabase project and PubChem: injected code would not run.
  The structure editor (JSME) needs a looser rule, so it lives in its own frame
  (`jsme.html`), which never shows notebook data.
- In Supabase, **Authentication → Providers → Email**: keep **Confirm email** on
  and set a minimum password length of at least 8.


### Send feedback (one more step)

7. **SQL Editor → New query**: paste all of `supabase-feedback.sql` and press
   **Run**. It creates the `feedback` table where the messages of the button
   **Send feedback** (⚙️ Settings, and the ⋯ menu of a reaction) arrive.

Read them in **Table editor → feedback**. Anybody using the app may write a
message (also without an account, so a problem can be reported before signing
in), but **nobody can read them from the app**: only you, from Supabase.
With the message travel only the version of the app, the language, the size of
the screen and the browser — never notebooks or reactions. At most 20 messages
per day and person. Until the file is run, the button says politely that
sending feedback is not set up yet.

### Inventory in the cloud and deleting an account (one more step)

8. **SQL Editor → New query**: paste all of `supabase-inventory-and-account.sql`
   and press **Run**. It does two things: it lets the **inventory** be saved in
   the cloud (so it is the same on the computer and on the phone), and it adds
   the function `delete_my_account()` behind the button **Delete my account and
   my data** (⚙️ Settings → Privacy and data).

That function always erases the account that is signed in, never another one,
and with it go its notebooks, reactions, inventory, reports and files. Until
the file is run the button says that it is not set up yet, and the inventory
stays only in each device.

### The inventory of a group (one more step)

9. **SQL Editor → New query**: paste all of `supabase-group-inventory.sql`
   and press **Run**. From then on, an entry of the inventory that belongs to
   a shared notebook can be changed by **everybody in that notebook** except
   the reader — not only by the person who wrote it down. That is what a
   shared bottle needs: whoever takes the last 20 mL writes it down.

Reactions are **not** affected: a member still edits only the reactions he or
she wrote. Only `kind = 'inventory'` has this wider rule.

### Captcha against robots (recommended before sharing the app widely)

Without it, a program could create hundreds of accounts. It uses Cloudflare
**Turnstile** (free). Steps 11 and 12 go **together**: with only one of them,
nobody can sign in.

10. At [dash.cloudflare.com](https://dash.cloudflare.com) (free account) →
    **Turnstile → Add widget**: any name, hostname `romanforonda.github.io`,
    mode **Managed**. It gives two keys: a **Site key** and a **Secret key**.
11. Supabase → **Authentication → Attack Protection → Enable Captcha
    protection**: provider **Turnstile**, paste the **Secret key**, Save.
12. Paste the **Site key** in `config.js` (`CAPTCHA_CONFIG.siteKey`), then
    commit and push.

To switch it off again: empty `siteKey` **and** disable it in Supabase.

### Moderation of Discover (run supabase-sharing.sql again)

13. **SQL Editor → New query**: paste all of `supabase-sharing.sql` again and
    press **Run** (it is safe to run it again). It adds the table `flags`.

Reports are read **only by you**, in Supabase → **Table editor**:
- `moderation_queue`: one line per reaction or person reported, with how many
  reports, the reasons and whether it is hidden now.
- `flags`: every report. To decide, write in the column **verdict** of any
  report of that reaction (or person — `experiment_id` empty):
  - `hide` → hidden from Discover for good;
  - `keep` → you looked and it is fine: it comes back, and new reports do not
    hide it again.

Something reported by **3 different people** is hidden by itself until you
decide. Nothing is ever deleted from the notebook of its owner.

### Automatic product (no setup)

In the **Reaction scheme** section there is a field **Reaction type**. Write
“Suzuki”, “acoplamiento amida”, “reductive amination”… and the app applies the
rule of that reaction to the **reactants** of the table (they need a structure)
and writes the product, with its formula, its MW and its name if PubChem knows
it. It is a **suggestion**: side products, regiochemistry and stereochemistry
are not predicted, so it is always checked by the chemist.

The 33 reactions it knows are a list at the top of `reactions.js`. To add one
of your own, copy a block, write the names people would type and its rule
(a “reaction SMARTS”: `reactant1.reactant2 >> product`), and add its name to
`i18n.js` (`reaction.<id>`). Nothing else has to be changed.

### Inventory

**Inventory** (in the menu) is the list of reagents you really have: name, CAS
number, structure, amount left and place (cupboard, shelf, fridge…). Typing a
CAS number and pressing **Look up in PubChem** fills in the rest.

Besides searching by text, it filters by **structure**: number of carbon atoms,
carbons by hybridisation (**sp³**, **sp²**, **sp**) and **functional groups**
(tap a group once for “it must have it”, twice for “it must not have it”).
Those numbers are worked out by the app with RDKit when the compound is saved,
so filtering is instant and works offline.

Without an account the inventory stays **on the device** (and inside the full
backup). With an account it goes up to the cloud like the notebooks, so the
same list is on the computer and on the phone.

At the top there is a selector: **“Mine (only me)”** or **“Group of …”**, one
per shared notebook. A bottle of a group is seen by everybody in that notebook,
and everybody but the reader can change it — including the amount left of a
bottle somebody else wrote down. Each entry can also say **“warn me below …”**:
when what is left goes under that number, the card says **“running out”** and
the view shows **“⚠ 3 running out”**, which is also a filter.

To write down what a reaction spent, open it and use **⋯ → Subtract from
inventory**. It looks for each reagent (by CAS number, then by name, then by
structure), works out how much was used **in the unit of the bottle** (121 mg
of a bottle in g → −0.12 g; 5 mL of a bottle in L → −0.01 L), shows the whole
list and changes nothing until you accept. Products are never subtracted, and
if you do it twice on the same reaction it warns you first.

> Before storing unpublished results in the cloud, check your institution's
> data policy (where the server is, who can access it).

## How the code is organized

| File             | What it contains                                             |
|------------------|--------------------------------------------------------------|
| `index.html`     | The **structure**: fields, buttons, tables, windows          |
| `styles.css`     | The **look**: colours, dark mode, phone/computer, printing   |
| `i18n.js`        | The **translations**: every visible text in English and Spanish |
| `app.js`         | The **behaviour**: views, filters, saving, settings, start-up |
| `components.js`  | The **compounds table**: calculations, roles, safety         |
| `characterization.js` | The **Characterization tab**: techniques, packing folders into .zip |
| `storage.js`     | **Where data is saved**, and conversion of data from old versions |
| `notebooks.js`   | The **notebooks** (projects) and their edit window           |
| `search.js`      | The **search** across all notebooks                          |
| `substructure.js`| The **substructure search** (RDKit)                          |
| `structure-editor.js` | The **structure editor** window (JSME)                  |
| `route.js`       | The **synthetic route** (linked reactions)                   |
| `timers.js`      | The **timers** with alarm                                    |
| `report.js`      | **Print / PDF**, Supporting Information, **vial labels**      |
| `sync.js`        | **Account and sync** between devices (Supabase)              |
| `sharing.js`     | **Shared notebooks**: roles, invitations, comments           |
| `discover.js`    | **Discover**: public reactions, researcher rating, public profile |
| `reactions.js`   | The **automatic product**: library of reactions and their rules |
| `inventory.js`   | The **inventory**: entries, filters by structure, functional groups |
| `splash.js`      | The **welcome screen** when the app opens                    |
| `feedback.js`    | **Send feedback**: report a problem or ask for something     |
| `account.js`     | **Privacy note** and **delete my account and my data**       |
| `empty.js`       | The **empty screens**: what each empty list says and offers  |
| `jsme.html`, `jsme-frame.js` | The structure editor in its own frame (security)  |
| `tests/`         | **Automatic tests** (see `tests/README.md`)                  |
| `config.js`      | Address and public key of your Supabase project              |
| `theme.js`       | **Light / dark** mode                                        |
| `sidebar.js`     | The **side bar**: menu, notebooks, recent reactions, account  |
| `backup.js`      | The **full backup** (export/import)                          |
| `structures.js`  | **Drawing of molecules and schemes**, formula and MW from SMILES |
| `pubchem.js`     | The **connection to PubChem**                                |
| `files.js`       | The **store of papers, photos and spectra** (IndexedDB)      |
| `sw.js`, `manifest.webmanifest`, `icons/` | The **installable app** and offline mode |
| `supabase-setup.sql` | Setup of the Supabase project (run once)                 |
| `supabase-sharing.sql` | Shared notebooks in Supabase (run once, after the setup) |
| `supabase-feedback.sql` | Table of the messages of "Send feedback" (run once)     |
| `supabase-inventory-and-account.sql` | The **inventory** in the cloud and the function that **erases an account** (run once) |
| `supabase-group-inventory.sql` | The inventory **of a group**: who may change a shared bottle (run once) |
| `lib/`           | Third-party libraries: no need to touch them (see below)     |
| `logo.svg`       | The **logo** (vector drawing, editable as text)              |
| `icons/icon-source.svg`, `tools/make-icons.ps1` | The **icon of the app** and the script that makes its `.png` (`pwsh tools/make-icons.ps1`) |

`app.js` is split into numbered sections (1. Settings, 2. Data, … 15. Start-up).

### Third-party libraries (in `lib/`)

| Library | Used for | Licence |
|---------|----------|---------|
| SmilesDrawer 2.4.2 | Drawing structures | MIT |
| JSME 2024.04.29 (`lib/jsme/`) | Structure editor | BSD-3 |
| RDKit.js 2026.9.3 (`lib/rdkit/`) | Substructure search, automatic product, inventory filters | BSD-3 |
| qrcode-generator 2.0.4 | QR codes on labels | MIT |
| supabase-js 2.120.0 | Account and sync | MIT |
| GHS pictograms (`lib/ghs/`) | Hazard pictograms | GHS standard symbols (UNECE) |

## First changes to practise

1. **Change the main colour**: in `styles.css`, change `--color-primary`.
2. **Your initials in the codes**: in `app.js`, change `CODE_PREFIX = 'EXP'`.
3. **Fix or change a text**: in `i18n.js`, find it in the `en` or `es` block.
4. **Density of a liquid you use often**: add it to `KNOWN_LIQUIDS` in `components.js`.
5. **Add a new field** (e.g. “Rf”):
   - in `index.html`, copy a `<label>…</label>`, set `name="rf"` and
     `data-i18n="general.rf"` on its text;
   - in `i18n.js`, add `'general.rf': 'Rf'` to both `en` and `es`;
   - in `app.js`, add `'rf'` to the `FIELDS` list.

After each change, save the file and reload the page (F5).
If something fails, press **F12 → Console** in the browser: errors show up there.

> The installed app keeps a copy of the files (`sw.js`). After uploading a change,
> the new version appears the **second** time the app is opened. If you add a new
> `.js` file, add it to `CORE_FILES` in `sw.js` and change `VERSION`.

## Roadmap

- [x] Installable on the phone and working offline (PWA).
- [x] Substructure search.
- [x] Structure editor (draw molecules with finger/mouse).
- [x] Sync between devices with a user account.
- [x] Shared notebooks for a research group, with comments.
- [x] Share a single reaction (read only) with someone outside the group.
- [x] Reproducibility reports: others repeat a reaction and say if it worked.
- [x] Discover: public notebooks, public profile and researcher rating.
- [x] Automatic product from the name of the reaction (Suzuki, amide coupling…).
- [x] Inventory of chemicals with filters by structure, synced between devices.
- [x] Privacy note and "delete my account and my data" (GDPR).
- [x] Inventory shared with the group, with low-stock warning and automatic
      subtraction of what a reaction used.
- [ ] **v1.0** – Play Store.
