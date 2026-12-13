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
- **Reagents and solvents table**: one row per compound with MW, mass, mmol, eq,
  volume, density, **concentration** (reagents in solution, e.g. n-BuLi 2.5 M) and
  **role**. Type one of mass, mmol, eq or mL and the rest is calculated.
  Products show their **yield** (with **purity** and **stoichiometry**) and the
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
| `config.js`      | Address and public key of your Supabase project              |
| `theme.js`       | **Light / dark** mode                                        |
| `sidebar.js`     | The **side bar**: menu, notebooks, recent reactions, account  |
| `backup.js`      | The **full backup** (export/import)                          |
| `structures.js`  | **Drawing of molecules and schemes**, formula and MW from SMILES |
| `pubchem.js`     | The **connection to PubChem**                                |
| `files.js`       | The **store of papers, photos and spectra** (IndexedDB)      |
| `sw.js`, `manifest.webmanifest`, `icons/` | The **installable app** and offline mode |
| `supabase-setup.sql` | Setup of the Supabase project (run once)                 |
| `lib/`           | Third-party libraries: no need to touch them (see below)     |
| `logo.svg`       | The **logo** (vector drawing, editable as text)              |

`app.js` is split into numbered sections (1. Settings, 2. Data, … 15. Start-up).

### Third-party libraries (in `lib/`)

| Library | Used for | Licence |
|---------|----------|---------|
| SmilesDrawer 2.4.2 | Drawing structures | MIT |
| JSME 2024.04.29 (`lib/jsme/`) | Structure editor | BSD-3 |
| RDKit.js 2026.9.3 (`lib/rdkit/`) | Substructure search | BSD-3 |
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
- [ ] **v1.0** – Shared notebooks for a research group; inventory of chemicals.
