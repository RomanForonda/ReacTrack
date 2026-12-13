# ⚗️ ReacTrack

A simple, mobile-friendly electronic lab notebook for organic chemistry.
Available in **English and Spanish** (selector at the top right).

Live version: https://romanforonda.github.io/ReacTrack/

## How to open it

Double-click `index.html`: it opens in your browser. Nothing needs to be installed.

> ⚠️ **Data is saved only in that browser, on that device.**
> If you clear the browser data, it is lost. Use **“Export full backup”** often
> and keep the `.json` in OneDrive, Google Drive or similar.

## What it does

- **Notebooks**, one per project, each with its own code prefix (e.g. `LIG-001`).
- **Reactions** with general data, a **reaction scheme** drawn from SMILES,
  conditions, procedure, purification and notes.
- **Reagents and solvents table**: one row per compound with MW, mass, mmol, eq,
  volume, density and **role** (reactant, catalyst, solvent or product).
  Type one of mass, mmol, eq or mL and the rest is calculated. Weighing the 1 eq
  reactant updates the scale. Products show their **yield**.
- **PubChem**: name suggestions, and MW, formula, SMILES and **GHS hazard
  pictograms** filled in automatically. Paste a SMILES yourself and the formula
  and MW are calculated.
- **Characterization**: spectra and analysis files (NMR, IR, MS, HPLC, ChemDraw…) with
  their technique and a note; raw NMR folders (TopSpin, VnmrJ) are packed into a `.zip`
  and their nucleus is detected. Plus a text field for the characterization data.
- **Papers (PDF) and photos** attached to each reaction.
- **Duplicate** a reaction to repeat it or change its scale.
- **Closed reactions**: saving one as “Done” makes it read only, with a history
  of every closing and unlocking.
- **Search** across all notebooks, ignoring accents and capitals.
- **Full backup** in a single `.json` file (data + papers + photos).

## Version history

- **v0.1** – Experiments, reagents with calculations, yield, backups.
- **v0.2** – Solvents, conditions and automatic data from PubChem.
- **v0.3** – Logo, tabs, papers (PDF) and photos.
- **v0.4** – Reaction scheme with structures, several products, MW from SMILES.
- **v0.5** – Main menu, notebooks per project, global search, schemes on the cards.
- **v0.6** – Single compounds table with roles, purification, GHS safety,
  duplicate, closed reactions and full backup.
- **v0.7** – Code translated to English; app in **English or Spanish**.
  Data saved by earlier versions is converted automatically the first time
  (the old copy is kept untouched in the browser), and old backups can still be imported.
- **v0.8** – Characterization tab (spectra and data); clearer main menu
  (Current notebook / All notebooks / Search).

## How the code is organized

| File             | What it contains                                             | Language   |
|------------------|--------------------------------------------------------------|------------|
| `index.html`     | The **structure**: fields, buttons, tables                   | HTML       |
| `styles.css`     | The **look**: colours, sizes, phone/computer                 | CSS        |
| `i18n.js`        | The **translations**: every visible text in English and Spanish | JavaScript |
| `app.js`         | The **behaviour**: views, saving, duplicating, closing       | JavaScript |
| `components.js`  | The **compounds table**: calculations, roles, safety         | JavaScript |
| `characterization.js` | The **Characterization tab**: techniques, packing folders into .zip | JavaScript |
| `storage.js`     | **Where data is saved**, and conversion of data from old versions | JavaScript |
| `notebooks.js`   | The **notebooks** (projects) and their edit window           | JavaScript |
| `search.js`      | The **search** across all notebooks                          | JavaScript |
| `backup.js`      | The **full backup** (export/import)                          | JavaScript |
| `structures.js`  | **Drawing of molecules and schemes**, formula and MW from SMILES | JavaScript |
| `pubchem.js`     | The **connection to PubChem** (names, MW, SMILES, hazards)   | JavaScript |
| `files.js`       | The **store of papers and photos** (IndexedDB)               | JavaScript |
| `lib/`           | Third-party libraries (SmilesDrawer, MIT licence) and GHS pictograms (`lib/ghs/`): no need to touch them | JavaScript / SVG |
| `logo.svg`       | The **logo** (vector drawing, editable as text)              | SVG        |

`app.js` is split into numbered sections (1. Settings, 2. Data, … 12. Start-up).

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

## Roadmap

- [ ] Installable on the phone and working offline (PWA).
- [ ] Substructure search (e.g. “all reactions with a pyridine ring”).
- [ ] Structure editor (draw molecules with finger/mouse).
- [ ] **v1.0** – Sync between devices with a user account (cloud database).
