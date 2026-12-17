# ReacTrack – setup and code guide

For whoever manages or develops the app. Users only need the [README](README.md).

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

### The automatic product (no setup)

In the **Reaction scheme** section there is a field **Reaction type**. Write
“Suzuki”, “acoplamiento amida”, “Ugi”, “glicosilación”… and the app applies
the rule of that reaction to the **reactants** of the table (they need a
structure) and writes the product, with its formula, its MW and its name if
PubChem knows it. It is a **suggestion**: side products, regiochemistry and
stereochemistry are not predicted, so it is always checked by the chemist.

The app knows **more than 100 reactions**, in these families: cross-couplings,
amides and esters, oxidations and reductions, cycloadditions, rearrangements,
**multicomponent** (Ugi, Passerini, Biginelli, Mannich, Strecker, A3, Petasis,
Kabachnik-Fields, Groebke-Blackburn-Bienaymé, Povarov, Hantzsch), **radical**
(Giese, Minisci, Barton-McCombie, ATRA, NBS), **carbohydrates** (glycosylation
with four kinds of donor, acetylation, Zemplén, benzylidene, acetonide, benzyl
and silyl protection), **ethers and epoxides**, **thiols and thioethers**,
**organoboron** (Miyaura, C–H borylation, hydroboration, Chan-Lam, Matteson),
**peptides** (Fmoc, Cbz, native chemical ligation), **nucleosides and
nucleotides** (Vorbrüggen, DMT, phosphoramidite, oxidation with I₂),
**organophosphorus** (Arbuzov, Michaelis-Becker, Pudovik, phosphonium salts),
**SuFEx** and sulfonamides, **bioorthogonal** (SPAAC, tetrazine/IEDDA,
Staudinger, oxime and hydrazone ligation) and **skeletal editing** (deleting
or inserting one nitrogen or one carbon, O → N swap).

They are a list at the top of `reactions.js`. To add one of your own, copy a
block, write the names people would type (English and Spanish) and its rule
(a “reaction SMARTS”: `reactant1.reactant2 >> product`), and add its name to
`i18n.js` (`reaction.<id>`). Two things to remember when writing a rule:

- Whatever the rule **writes down on the left is taken away** unless it also
  appears on the right. That is how a group is removed; but it also means that
  the methyls of an acetone, if they are written, disappear from the product.
  To ask for them without writing them down, use `$(…)`: `[CX3;$(C([CH3])[CH3]):5]`.
- `repeat: true` applies the rule again to its own product until nothing
  changes: that is how a reagent that touches **every** group works
  (acetylating all the OH of a sugar, taking off all the silyls…).

The suite `tests/suites/17-reaction-library.txt` checks every rule against the
structure a chemist would draw. Add yours there too.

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

