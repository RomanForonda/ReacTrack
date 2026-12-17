<p align="center">
  <img src="logo.svg" alt="ReacTrack logo" width="140">
</p>

<h1 align="center">ReacTrack</h1>

<p align="center">
  <b>The lab notebook for organic chemists that fits in your pocket.</b><br>
  Free · works offline · English and Spanish
</p>

<p align="center">
  <a href="https://romanforonda.github.io/ReacTrack/"><b>▶ Open the app</b></a>
</p>

<p align="center">
  <img src="docs/screenshots/phone-notebook.png" alt="A notebook with its reactions" width="200">
  <img src="docs/screenshots/phone-reaction.png" alt="Reaction scheme" width="200">
  <img src="docs/screenshots/phone-reagents.png" alt="Reagents table with the yield" width="200">
  <img src="docs/screenshots/phone-inventory.png" alt="Inventory with storage advice" width="200">
</p>

---

## Why ReacTrack?

- 📱 **Made for the bench**: use it on your phone next to the fume hood, or on your computer at the desk.
- ✈️ **Works without internet**: install it like an app and it keeps working offline.
- 🧮 **Does the maths for you**: type the mass, mmol, eq or mL, and it works out the rest.
- 🔬 **Knows chemistry**: it draws structures, gets data from PubChem, shows hazards and searches by substructure.
- 👥 **Made for groups**: shared notebooks, a shared inventory and comments.
- 🔒 **Your data stays yours**: no account is needed, there are no ads and no tracking, and you can erase everything with one tap.
- 💸 **Free**: nothing to install, nothing to pay.

<p align="center">
  <img src="docs/screenshots/desktop-reaction.png" alt="ReacTrack on a computer: scheme and reagents table" width="820">
</p>

## How to start

1. Open **https://romanforonda.github.io/ReacTrack/**.
2. Install it on your phone: ⚙️ → **Install app**. On an iPhone, use **Share → Add to Home Screen**.
3. Optionally, create an account in ⚙️ to sync your phone and computer.

> ⚠️ Without an account, your data is saved only on that device. Create an account or use **Export full backup** from time to time.

## What's inside

| | Section | How it works |
|---|---|---|
| 📓 | **Notebooks** | One notebook per project, each with its own code (`LIG-001`, `LIG-002`…). You can filter them by status or tag. |
| ⚗️ | **Reactions** | Each reaction has its scheme, conditions, procedure, purification and notes. Timers with an alarm can write the time straight into the procedure. |
| 🧪 | **Reagents table** | Add a compound by name or CAS number, and PubChem fills in the MW, formula, structure and GHS pictograms. Type one quantity and the rest is calculated, including purity, density and solution concentration. Products show their yield. |
| ✏️ | **Structures** | Draw molecules with your finger or mouse. Type the name of the reaction and the app suggests the product: it knows more than 100, from Suzuki and amide couplings to multicomponent, carbohydrate, peptide, nucleotide, boron, phosphorus, SuFEx, bioorthogonal and skeletal-editing reactions. |
| 📈 | **Characterization** | Attach NMR, IR, MS and HPLC spectra, ChemDraw files, papers and photos. Raw NMR folders are packed automatically. |
| 🔗 | **Synthetic route** | Reactions are linked when the product of one is the reactant of the next, and you can start the next step with one tap. |
| 🔍 | **Search** | Search all your notebooks by text or **substructure**, either drawn or as SMILES/SMARTS. |
| 🖨️ | **Reports** | Print a reaction to PDF, export Supporting Information (PDF or Word), and print vial labels with a QR code that opens the reaction. |
| 📦 | **Inventory** | The reagents you really have, with their amount and place. It filters by functional group and type of carbon, warns you when something is running out, and subtracts what a reaction used. It also suggests **how to store** each compound (fridge, dry, inert gas…). You can show the list as rows, cards, a grid or a table. |
| 👥 | **Groups** | Share a notebook as owner, member or reader, leave comments, and share a group inventory. You can also share a single reaction with someone outside the group. |
| 🌍 | **Discover** | Publish your finished reactions. Other chemists can find them, repeat them and say whether they worked. |

## Privacy

Without an account, your notebooks never leave your device. With an account, your data is kept on a server in the EU and only you and the people you choose can see it. You can read the [privacy policy](https://romanforonda.github.io/ReacTrack/privacy.html).

## For developers

ReacTrack is plain HTML, CSS and JavaScript, with no build step. To set up the cloud and find your way around the code, see **[SETUP.md](SETUP.md)**.

## Roadmap

- [x] Offline app, sync, shared notebooks, Discover and inventory
- [ ] **v1.0**: Play Store
