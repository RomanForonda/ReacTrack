// =============================================================
//  ReacTrack · inventory.js
//  INVENTORY: the reagents your group really has, where they are and
//  how much is left.
//
//  Each entry is an object:
//   { id, name, cas, smiles, formula, mw, amount, unit, location,
//     supplier, notes, created, modified, properties }
//
//  "properties" is what the app WORKS OUT from the structure, so the
//  filters are instant and work offline:
//   { carbons, sp3, sp2, sp, rings, aromaticRings, groups: ['amine', …] }
//  It is calculated with RDKit (the same engine as the substructure
//  search) when the entry is saved, and recalculated for old entries the
//  first time the Inventory is opened with a connection.
//
//  WHAT YOU CAN FILTER BY:
//   - text (name, CAS, place, formula)
//   - number of carbon atoms (from … to …)
//   - carbons by hybridisation: sp³, sp² and sp (from … to …)
//   - functional groups: with (+) or without (−) each one
//
//  WHERE IT IS SAVED: in this device (localStorage, key
//  "reactrack-inventory"), inside the full backup and, with an account,
//  in the cloud as well: the bottles written down on the phone are on the
//  computer too (v0.19; it needs supabase-inventory-and-account.sql).
//
//  MINE OR THE GROUP'S (v0.20): an entry with no "notebookId" is yours and
//  only yours. An entry that carries the id of a SHARED notebook is the
//  inventory of that group: everybody in it sees it, and everybody but
//  the reader may change it (also the bottles written down by somebody
//  else — whoever takes the last 20 mL writes it down). The selector at
//  the top of the view chooses which inventory is being looked at. The
//  real protection is in the cloud: supabase-group-inventory.sql.
//
//  RUNNING OUT (v0.20): each entry may have a "minAmount". When what is
//  left goes to or below it, the card shows "running out" and the view
//  says how many bottles are in that state.
//
//  WHERE TO KEEP IT (v0.21): each entry may have a "storage" with the
//  recommendation worked out from PubChem (storage-advice.js): fridge,
//  dry place, flammables cabinet… It is asked for when "Look up in
//  PubChem" is used, with the button "Recommend", and by itself when an
//  entry without it is opened.
//
//  HOW THE LIST LOOKS (v0.21): like the file explorer of Windows, four
//  views — narrow rows, wide rows (cards), grid and details (a table).
//  The structure is drawn on the right of each entry (or on top, in the
//  grid). The view chosen is remembered on this device.
// =============================================================

const INVENTORY_KEY = 'reactrack-inventory';
let inventory = loadList(INVENTORY_KEY);

function saveInventory() {
  saveList(INVENTORY_KEY, inventory);
  scheduleSync(); // copy to the cloud in a few seconds, if signed in (sync.js)
}


// -------------------------------------------------------------
// WHOSE BOTTLE IS IT: MINE, OR THE GROUP'S  (v0.20)
// -------------------------------------------------------------

// Which inventory is open: '' = mine alone, or the id of a notebook
// (= the group of that notebook). Remembered between visits.
const INVENTORY_PLACE_KEY = 'reactrack-inventory-place';
let inventoryPlace = localStorage.getItem(INVENTORY_PLACE_KEY) ?? '';

// Where an entry lives ('' = my own inventory)
const placeOf = (item) => item.notebookId ?? '';

// The entries of the inventory that is open
const inventoryHere = () => inventory.filter(item => placeOf(item) === inventoryPlace);

// May I change this entry?
//   mine (no notebook)    → yes
//   inventory of a group  → everybody in it except the reader
function canEditInventoryItem(item) {
  const notebook = placeOf(item);
  if (!notebook) return isMine(item);  // (sharing.js)
  const role = notebookRole(notebook); // (sharing.js)
  return role ? role !== 'reader' : isMine(item);
}

// May I add a bottle to the inventory that is open?
function canAddInventoryHere() {
  const role = inventoryPlace ? notebookRole(inventoryPlace) : null;
  return role ? role !== 'reader' : true;
}

// Name of an inventory, for the selector and for the cards
function inventoryPlaceName(notebookId) {
  if (!notebookId) return t('inventory.placeMine');
  const notebook = findNotebook(notebookId); // (notebooks.js)
  return t('inventory.placeNotebook', { name: notebook?.name ?? '?' });
}

const inventoryPlaceSelect = document.getElementById('inventory-place');
const inventoryBelongs = document.getElementById('inventory-belongs');

// Fills the two selectors (the one of the view and the one of the window)
// with: "My inventory" + one line per notebook.
function paintInventoryPlaces() {
  const places = ['', ...notebooks.map(notebook => notebook.id)];
  // The chosen inventory no longer exists (the notebook was deleted): back to mine
  if (!places.includes(inventoryPlace)) inventoryPlace = '';
  for (const select of [inventoryPlaceSelect, inventoryBelongs]) {
    const chosen = select.value;
    select.innerHTML = '';
    for (const place of places) {
      const option = create('option', '', inventoryPlaceName(place));
      option.value = place;
      select.append(option);
    }
    select.value = places.includes(chosen) ? chosen : '';
  }
  inventoryPlaceSelect.value = inventoryPlace;
}

inventoryPlaceSelect.addEventListener('change', () => {
  inventoryPlace = inventoryPlaceSelect.value;
  localStorage.setItem(INVENTORY_PLACE_KEY, inventoryPlace);
  paintInventory();
});


// -------------------------------------------------------------
// WHAT IS LEFT, AND WHEN IT IS RUNNING OUT  (v0.20)
// -------------------------------------------------------------

// Each unit, with the family it belongs to and how much of the base unit
// it is worth. Base units: mg (mass), mL (volume) and mmol (amount).
// They are used to take away from a bottle what a reaction has used.
const UNITS = {
  mg: { family: 'mass', base: 1 }, g: { family: 'mass', base: 1000 }, kg: { family: 'mass', base: 1e6 },
  mL: { family: 'volume', base: 1 }, L: { family: 'volume', base: 1000 },
  mmol: { family: 'amount', base: 1 }, mol: { family: 'amount', base: 1000 },
  units: { family: 'units', base: 1 },
};

const unitFamily = (unit) => UNITS[unit]?.family ?? null;

// "2.5" + "L" → 2500 (mL). null if there is no number.
function inBaseUnits(value, unit) {
  const number = parseFloat(value);
  if (!Number.isFinite(number) || !UNITS[unit]) return null;
  return number * UNITS[unit].base;
}

// The other way round: 2500 mL → 2.5 if the unit is "L"
const fromBaseUnits = (value, unit) => value / (UNITS[unit]?.base ?? 1);

// Is this bottle running out? (only if a minimum was written)
function isLowStock(item) {
  const left = parseFloat(item.amount);
  const least = parseFloat(item.minAmount);
  return Number.isFinite(left) && Number.isFinite(least) && left <= least;
}

// Units offered for the amount (their names are in i18n.js: unit.g…)
const INVENTORY_UNITS = ['g', 'mg', 'kg', 'mL', 'L', 'mol', 'mmol', 'units'];


// -------------------------------------------------------------
// WHAT THE APP WORKS OUT FROM A STRUCTURE
// -------------------------------------------------------------

// The functional groups the filter offers, each one written as a SMARTS
// (the same language as the substructure search).
// TO ADD ONE: write a line here and its name in i18n.js (group.<id>).
const FUNCTIONAL_GROUPS = [
  { id: 'alcohol',    smarts: '[CX4;!$(C(O)[O,N,S])][OX2H1]' },
  { id: 'phenol',     smarts: '[c][OX2H1]' },
  { id: 'ether',      smarts: '[OD2]([#6;!$(C=O)])[#6;!$(C=O)]' },
  { id: 'aldehyde',   smarts: '[CX3H1](=O)[#6]' },
  { id: 'ketone',     smarts: '[#6][CX3](=O)[#6]' },
  { id: 'acid',       smarts: '[CX3](=O)[OX2H1]' },
  { id: 'ester',      smarts: '[CX3](=O)[OX2H0][#6]' },
  { id: 'amide',      smarts: '[CX3](=O)[NX3]' },
  { id: 'amine1',     smarts: '[NX3H2;!$(N[#6]=[O,N,S]);!$(N=*)][#6]' },
  { id: 'amine2',     smarts: '[NX3H1;!$(N[#6]=[O,N,S]);!$(N=*)]([#6])[#6]' },
  { id: 'amine3',     smarts: '[NX3H0;!$(N[#6]=[O,N,S]);!$(N=*);!$([N+])]([#6])([#6])[#6]' },
  { id: 'nitrile',    smarts: '[NX1]#[CX2]' },
  { id: 'nitro',      smarts: '[NX3+](=O)[O-]' },
  { id: 'azide',      smarts: '[NX2]=[N+]=[N-]' },
  { id: 'halideAr',   smarts: '[c][F,Cl,Br,I]' },
  { id: 'halideAlk',  smarts: '[CX4][F,Cl,Br,I]' },
  { id: 'alkene',     smarts: '[CX3]=[CX3]' },
  { id: 'alkyne',     smarts: '[CX2]#[CX2]' },
  { id: 'aromatic',   smarts: 'c1ccccc1' },
  { id: 'heteroArom', smarts: '[n,o,s;a]' },
  { id: 'boron',      smarts: '[#5]' },
  { id: 'thiol',      smarts: '[SX2H1]' },
  { id: 'sulfonamide', smarts: '[SX4](=O)(=O)[NX3]' },
  { id: 'sulfone',    smarts: '[#6][SX4](=O)(=O)[#6]' },
  { id: 'phosphorus', smarts: '[#15]' },
  { id: 'metal',      smarts: '[Li,Mg,Zn,Sn,Si,B,Pd,Cu,Fe,Ni,Ru,Rh,Ir,Pt,Au,Ag,Ti,Al]' },
];

// How the carbons are counted by hybridisation:
//   sp³ = four single bonds (CX4)        e.g. CH₃, CH₂
//   sp² = three connections (C=O, C=C, and all aromatic carbons)
//   sp  = two connections (triple bonds, allenes)
const HYBRIDISATION = {
  sp3: '[CX4]',
  sp2: '[$([CX3]),$([cX3])]',
  sp:  '[$([CX2]#*),$([CX2](=*)=*)]',
};

// Counts how many times a SMARTS appears in a molecule (0 if it never does).
function countMatches(RDKit, molecule, smarts, cache) {
  if (!cache.has(smarts)) {
    const query = RDKit.get_qmol(smarts);
    cache.set(smarts, query && query.is_valid() ? query : null);
  }
  const query = cache.get(smarts);
  if (!query) return 0;
  try {
    // get_substruct_matches gives a list in JSON: "[{...}, {...}]"
    return JSON.parse(molecule.get_substruct_matches(query)).length;
  } catch (error) {
    return 0;
  }
}

// Works out the properties of one SMILES. Returns null if the structure
// cannot be read (or if RDKit is not available).
function propertiesOf(RDKit, smiles, cache) {
  let molecule = null;
  try {
    molecule = RDKit.get_mol(smiles);
    if (!molecule || !molecule.is_valid()) return null;
    const properties = {
      carbons: countMatches(RDKit, molecule, '[#6]', cache),
      heavyAtoms: countMatches(RDKit, molecule, '[!#1]', cache),
      groups: [],
    };
    for (const [name, smarts] of Object.entries(HYBRIDISATION)) {
      properties[name] = countMatches(RDKit, molecule, smarts, cache);
    }
    for (const group of FUNCTIONAL_GROUPS) {
      if (countMatches(RDKit, molecule, group.smarts, cache) > 0) properties.groups.push(group.id);
    }
    return properties;
  } catch (error) {
    return null;
  } finally {
    molecule?.delete?.();
  }
}

// Fills in the properties of the entries that do not have them yet
// (new ones, or saved before this version). RDKit is heavy, so it is
// loaded only when there is really something to work out.
let calculatingProperties = false;
async function updateInventoryProperties() {
  const pending = inventory.filter(item => item.smiles && !item.properties);
  if (!pending.length || calculatingProperties) return;
  calculatingProperties = true;
  try {
    const RDKit = await loadRDKit(); // (substructure.js)
    const cache = new Map();
    for (const item of pending) {
      item.properties = propertiesOf(RDKit, item.smiles, cache) ?? {};
    }
    saveInventory();
    if (activeView === 'view-inventory') paintInventory();
  } catch (error) {
    // No connection the first time: the filters by structure simply say so
  } finally {
    calculatingProperties = false;
  }
}


// -------------------------------------------------------------
// THE FILTERS
// -------------------------------------------------------------

// State of the group buttons: id → 'yes' (must have) or 'no' (must not have)
const groupFilters = new Map();

// "Only the ones that are running out" (v0.20), switched on by the notice
let lowStockOnly = false;

const inventorySearch = document.getElementById('inventory-search');
const inventoryList = document.getElementById('inventory-list');
const groupFilterBox = document.getElementById('inventory-groups');

// Reads one of the "from / to" boxes ('' = no limit)
function rangeValue(id) {
  const value = parseFloat(document.getElementById(id)?.value);
  return Number.isFinite(value) ? value : null;
}

// Is the number inside the range asked for?
function insideRange(value, min, max) {
  if (min !== null && !(value >= min)) return false;
  if (max !== null && !(value <= max)) return false;
  return true;
}

// Does one entry pass all the filters?
function matchesInventoryFilters(item) {
  if (lowStockOnly && !isLowStock(item)) return false;
  const text = inventorySearch.value.trim().toLowerCase();
  if (text) {
    // (v0.21) also the storage labels: "fridge" finds what goes in the fridge
    const storageWords = (item.storage?.tags ?? []).map(tag => t('storage.' + tag));
    const haystack = [item.name, item.cas, item.location, item.formula, item.supplier, item.notes, ...storageWords]
      .filter(Boolean).join(' ').toLowerCase();
    if (!haystack.includes(text)) return false;
  }

  const properties = item.properties ?? {};
  const needsStructure = groupFilters.size > 0
    || ['carbons', 'sp3', 'sp2', 'sp'].some(name =>
      rangeValue(`filter-${name}-min`) !== null || rangeValue(`filter-${name}-max`) !== null);
  // A filter about the structure: an entry without a structure cannot pass it
  if (needsStructure && !item.smiles) return false;

  for (const name of ['carbons', 'sp3', 'sp2', 'sp']) {
    const min = rangeValue(`filter-${name}-min`);
    const max = rangeValue(`filter-${name}-max`);
    if ((min !== null || max !== null) && !insideRange(properties[name] ?? 0, min, max)) return false;
  }

  for (const [group, wanted] of groupFilters) {
    const has = (properties.groups ?? []).includes(group);
    if (wanted === 'yes' && !has) return false;
    if (wanted === 'no' && has) return false;
  }
  return true;
}

// The group buttons. Tapping one goes round: nothing → with → without.
function paintGroupFilters() {
  groupFilterBox.innerHTML = '';
  for (const group of FUNCTIONAL_GROUPS) {
    const state = groupFilters.get(group.id);
    const button = create('button', 'group-chip', t('group.' + group.id));
    button.type = 'button';
    if (state) button.dataset.state = state; // styles.css colours it green or red
    button.setAttribute('aria-pressed', String(Boolean(state)));
    button.title = t(state === 'yes' ? 'inventory.groupYes'
      : state === 'no' ? 'inventory.groupNo' : 'inventory.groupOff');
    button.addEventListener('click', () => {
      const next = state === undefined ? 'yes' : state === 'yes' ? 'no' : undefined;
      if (next) groupFilters.set(group.id, next);
      else groupFilters.delete(group.id);
      paintInventory(); // redraws the list and the buttons
    });
    groupFilterBox.append(button);
  }
}

// "Clear filters"
function clearInventoryFilters() {
  inventorySearch.value = '';
  lowStockOnly = false;
  for (const name of ['carbons', 'sp3', 'sp2', 'sp']) {
    for (const end of ['min', 'max']) document.getElementById(`filter-${name}-${end}`).value = '';
  }
  groupFilters.clear();
  paintInventory();
}


// -------------------------------------------------------------
// THE LIST
// -------------------------------------------------------------

// Amount with its unit: "25 g". Empty if there is no amount written.
function amountText(item) {
  if (!item.amount) return '';
  const unit = INVENTORY_UNITS.includes(item.unit) ? t('unit.' + item.unit) : (item.unit ?? '');
  return `${item.amount} ${unit}`.trim();
}

function paintInventory() {
  // The buttons of the functional groups (they are drawn here, and not
  // when this file loads, because they use create(), which is in app.js;
  // this also puts them in the right language after a change of language)
  paintGroupFilters();
  paintInventoryPlaces();      // mine / of each group (v0.20)
  updateInventoryProperties(); // works out what is missing, in the background

  const here = inventoryHere();
  const found = here
    .filter(matchesInventoryFilters)
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));

  // (v0.21) The list is drawn in the view chosen with the buttons
  paintInventoryViewButtons();
  inventoryList.dataset.view = inventoryView; // styles.css lays it out
  inventoryList.innerHTML = '';
  if (inventoryView === 'details' && found.length) inventoryList.append(createInventoryTableHeader());
  for (const item of found) {
    inventoryList.append(INVENTORY_VIEWS[inventoryView](item));
  }
  trimInventoryStructures();

  // A reader of a shared notebook only looks at it
  document.getElementById('btn-new-inventory').hidden = !canAddInventoryHere();

  // "3 bottles are running out": only when there are some, and it is a
  // button, so one tap shows just those (v0.20)
  const low = here.filter(isLowStock).length;
  const notice = document.getElementById('inventory-low-notice');
  notice.hidden = low === 0;
  notice.textContent = lowStockOnly
    ? t('inventory.lowShowingAll')
    : t('inventory.lowNotice', { count: low });

  document.getElementById('inventory-empty').hidden = here.length > 0;
  document.getElementById('inventory-no-matches').hidden = here.length === 0 || found.length > 0;
  document.getElementById('inventory-summary').textContent = here.length
    ? t('inventory.summary', { found: found.length, total: here.length })
    : '';
}

// The notice of what is running out works as a filter switch
document.getElementById('inventory-low-notice').addEventListener('click', () => {
  lowStockOnly = !lowStockOnly;
  paintInventory();
});

// -------------------------------------------------------------
// THE STRUCTURE ON THE RIGHT OF EACH ENTRY  (v0.21)
// -------------------------------------------------------------

// Drawing a molecule takes a few milliseconds, and the list is redrawn
// while typing in the search box: each drawing is kept (smiles → the SVG)
// and the same drawing is moved to the new list instead of drawn again.
const structureDrawings = new Map();

// A box with the drawing of the structure (or empty, without a structure)
function structureThumb(smiles) {
  const box = create('div', 'inv-structure');
  if (!smiles) {
    box.classList.add('inv-structure-empty');
    return box;
  }
  let svg = structureDrawings.get(smiles);
  if (svg && svg.isConnected) svg = svg.cloneNode(true); // the same compound twice in the list
  if (!svg) {
    svg = drawMolecule(smiles)?.svg ?? null; // (structures.js)
    if (!svg) {
      box.classList.add('inv-structure-empty');
      return box;
    }
    structureDrawings.set(smiles, svg);
  }
  box.append(svg);
  return box;
}

// The library draws inside a square with white gaps around: once the
// drawings are on the screen, they are cropped to the molecule (only
// once each; structures.js)
function trimInventoryStructures() {
  requestAnimationFrame(() => {
    for (const svg of inventoryList.querySelectorAll('.inv-structure svg:not([data-trimmed])')) {
      trimMolecule(svg);
      if (svg.getBBox().width > 0) svg.dataset.trimmed = '1';
    }
  });
}


// -------------------------------------------------------------
// THE FOUR VIEWS OF THE LIST  (v0.21)
//   compact  → narrow rows: one line per bottle
//   cards    → wide rows: everything (as before), structure on the right
//   grid     → tiles with a big structure
//   details  → a table with columns
// -------------------------------------------------------------

const INVENTORY_VIEW_KEY = 'reactrack-inventory-view';
let inventoryView = localStorage.getItem(INVENTORY_VIEW_KEY) ?? 'cards';

// The badges of the top right: amount and "running out"
function inventoryBadges(item) {
  const badges = create('span', 'card-status');
  const amount = amountText(item);
  if (amount) badges.append(create('span', 'status-badge badge-amount', amount));
  // Running out (v0.20): the amount left is at or below the minimum written
  if (isLowStock(item)) badges.append(create('span', 'status-badge badge-low', t('inventory.low')));
  return badges;
}

// An entry of the list: it opens the window when tapped
function inventoryEntry(item, className) {
  const entry = create('li', 'card ' + className);
  entry.dataset.id = item.id;
  onCardActivate(entry, () => openInventoryDialog(item)); // (app.js)
  return entry;
}

// Wide rows (the card of always) with the structure on the right
function createInventoryCard(item) {
  const header = create('div', 'card-header');
  header.append(create('strong', '', item.name || t('inventory.noName')), inventoryBadges(item));

  // Second line: place, CAS and formula
  const details = [];
  if (item.location) details.push(withIcon('pin', item.location)); // (icons.js)
  if (item.cas) details.push('CAS ' + item.cas);
  if (item.formula) details.push(item.formula);
  if (item.supplier) details.push(item.supplier);
  // In the inventory of a group: who wrote this bottle down
  if (placeOf(item) && !isMine(item)) {
    details.push(t('inventory.addedBy', { who: authorLabel(item) })); // (sharing.js)
  }

  // Left: the texts. Right: the structure.
  const body = create('div', 'inv-body');
  body.append(header, joinParts(create('div', 'muted'), details));

  // (v0.21) Where to keep it
  if (item.storage?.tags?.length) body.append(storageChips(item.storage)); // (storage-advice.js)

  // What the app worked out from the structure (only if it is known)
  const properties = item.properties;
  if (properties?.carbons !== undefined) {
    const line = create('div', 'muted small');
    line.textContent = t('inventory.structureLine', {
      carbons: properties.carbons, sp3: properties.sp3 ?? 0,
      sp2: properties.sp2 ?? 0, sp: properties.sp ?? 0,
    });
    body.append(line);
    if (properties.groups?.length) {
      const groupLine = create('div', 'tag-line');
      for (const group of properties.groups) {
        groupLine.append(create('span', 'tag', t('group.' + group)));
      }
      body.append(groupLine);
    }
  }
  if (item.notes) body.append(create('div', 'muted small', item.notes));

  const card = inventoryEntry(item, 'inv-card');
  card.append(body, structureThumb(item.smiles));
  return card;
}

// Narrow rows: small structure · name · place · storage · amount
function createInventoryRow(item) {
  const row = inventoryEntry(item, 'inv-row');
  const name = create('strong', 'inv-name', item.name || t('inventory.noName'));
  const place = create('span', 'muted inv-place', item.location || '');
  const storage = item.storage?.tags?.length ? storageChips(item.storage, true) : create('span');
  row.append(structureThumb(item.smiles), name, place, storage, inventoryBadges(item));
  return row;
}

// Grid: a tile with the structure big and the name under it
function createInventoryTile(item) {
  const tile = inventoryEntry(item, 'inv-tile');
  tile.append(structureThumb(item.smiles), create('strong', 'inv-name', item.name || t('inventory.noName')));
  const line = joinParts(create('div', 'muted small'), [amountText(item), item.location]);
  tile.append(line);
  if (isLowStock(item)) tile.append(create('span', 'status-badge badge-low', t('inventory.low')));
  if (item.storage?.tags?.length) tile.append(storageChips(item.storage, true));
  return tile;
}

// Details: a table. The columns are the same in the header and in each row.
const INVENTORY_COLUMNS = ['structure', 'name', 'cas', 'amount', 'location', 'storage'];

function createInventoryTableHeader() {
  const header = create('li', 'inv-table-row inv-table-header');
  header.setAttribute('aria-hidden', 'true'); // only the look of a table: each row says it all
  for (const column of INVENTORY_COLUMNS) {
    header.append(create('span', 'inv-col inv-col-' + column, column === 'structure' ? '' : t('inventory.col.' + column)));
  }
  return header;
}

function createInventoryTableRow(item) {
  const row = inventoryEntry(item, 'inv-table-row');
  const cell = (column, content) => {
    const element = create('span', 'inv-col inv-col-' + column);
    if (content instanceof Node) element.append(content);
    else if (content) element.textContent = content;
    return element;
  };
  const amount = create('span');
  amount.append(amountText(item));
  if (isLowStock(item)) amount.append(' ', create('span', 'status-badge badge-low', t('inventory.low')));
  row.append(
    cell('structure', structureThumb(item.smiles)),
    cell('name', create('strong', '', item.name || t('inventory.noName'))),
    cell('cas', item.cas),
    cell('amount', amount),
    cell('location', item.location),
    cell('storage', item.storage?.tags?.length ? storageChips(item.storage, true) : ''),
  );
  return row;
}

// Each view → the function that draws one entry
const INVENTORY_VIEWS = {
  compact: createInventoryRow,
  cards: createInventoryCard,
  grid: createInventoryTile,
  details: createInventoryTableRow,
};
if (!INVENTORY_VIEWS[inventoryView]) inventoryView = 'cards';

// The four buttons of the view (like "View" in the file explorer)
function paintInventoryViewButtons() {
  for (const button of document.querySelectorAll('#inventory-views button')) {
    const chosen = button.dataset.view === inventoryView;
    button.setAttribute('aria-pressed', String(chosen));
    button.title = t('inventory.view.' + button.dataset.view);
    button.setAttribute('aria-label', button.title);
  }
}

function setInventoryView(view) {
  if (!INVENTORY_VIEWS[view]) return;
  inventoryView = view;
  localStorage.setItem(INVENTORY_VIEW_KEY, view);
  paintInventory();
}

for (const button of document.querySelectorAll('#inventory-views button')) {
  button.addEventListener('click', () => setInventoryView(button.dataset.view));
}


// -------------------------------------------------------------
// THE WINDOW TO ADD OR CHANGE AN ENTRY
// -------------------------------------------------------------

const inventoryDialog = document.getElementById('inventory-dialog');
const inventoryForm = document.getElementById('inventory-form');
const inventoryStatus = document.getElementById('inventory-status');
let editingInventoryItem = null;

// item = null → a new entry
function openInventoryDialog(item = null) {
  editingInventoryItem = item;
  document.getElementById('inventory-dialog-title').textContent =
    t(item ? 'inventory.editTitle' : 'inventory.newTitle');
  for (const field of ['name', 'cas', 'smiles', 'formula', 'mw', 'amount', 'minAmount', 'location', 'supplier', 'notes']) {
    inventoryForm.elements[field].value = item?.[field] ?? '';
  }
  inventoryForm.elements.unit.value = item?.unit ?? 'g';
  // Mine or the group's: a new bottle goes to the inventory that is open
  paintInventoryPlaces();
  inventoryForm.elements.notebookId.value = item ? placeOf(item) : inventoryPlace;

  // A reader (or somebody else's personal entry): it can be looked at, not changed
  const mayEdit = item ? canEditInventoryItem(item) : canAddInventoryHere();
  setInventoryFormReadOnly(!mayEdit);
  // Only the person who wrote a bottle down moves it from one inventory to
  // another: if somebody else took it out of the group, its author would be
  // the only one able to change it, and nobody would see it any more.
  if (mayEdit) inventoryForm.elements.notebookId.disabled = Boolean(item) && !isMine(item);
  document.getElementById('btn-delete-inventory').hidden = !item || !mayEdit;
  inventoryStatus.textContent = mayEdit ? '' : t('inventory.readOnly');

  // (v0.21) Structure on the right and where to keep it
  paintDialogStructure();
  dialogStorage = item?.storage ?? null;
  lastFoundCid = item?.storage?.cid ?? null;
  paintDialogStorage();
  inventoryDialog.showModal();
  // An entry with a name or a CAS but without a recommendation: it is
  // asked for now, quietly (it is saved only if "Save" is pressed)
  if (item && !dialogStorage && (item.cas || item.name)) recommendStorage(true);
}


// -------------------------------------------------------------
// THE WINDOW: STRUCTURE AND WHERE TO KEEP IT  (v0.21)
// -------------------------------------------------------------

// The recommendation shown in the window (saved with the entry on "Save")
let dialogStorage = null;
// The PubChem number of the compound found last, so it is not looked up twice
let lastFoundCid = null;
// Each request gets a number: an answer that arrives after the window was
// closed or opened for another bottle is thrown away
let storageRequest = 0;

const dialogStructure = document.getElementById('inventory-structure-preview');
const storageChipsBox = document.getElementById('inventory-storage-chips');
const storageNote = document.getElementById('inventory-storage-note');

// The drawing of the SMILES written in the window
function paintDialogStructure() {
  dialogStructure.innerHTML = '';
  const smiles = inventoryForm.elements.smiles.value.trim();
  const molecule = smiles ? drawMolecule(smiles) : null; // (structures.js)
  dialogStructure.hidden = !molecule;
  if (!molecule) return;
  dialogStructure.append(molecule.svg);
  requestAnimationFrame(() => trimMolecule(molecule.svg));
}

function paintDialogStorage(note = '') {
  storageChipsBox.innerHTML = '';
  if (dialogStorage?.tags?.length) {
    storageChipsBox.append(storageChips(dialogStorage)); // (storage-advice.js)
    // Why each label was given, written out (on the phone there is no "hover")
    const reasons = dialogStorage.tags
      .filter(tag => dialogStorage.why?.[tag])
      .map(tag => `${t('storage.' + tag)}: ${dialogStorage.why[tag]}`);
    if (reasons.length) storageChipsBox.append(create('p', 'muted small storage-why', reasons.join(' — ')));
  }
  storageNote.textContent = note || (dialogStorage ? t('storage.disclaimer') : t('storage.none'));
}

// "Recommend": finds the compound in PubChem (by CAS or by name, unless it
// was just found) and works out where to keep it.
// quiet = true → when the window opens by itself: no "write a name" message.
async function recommendStorage(quiet = false) {
  const typed = inventoryForm.elements.cas.value.trim() || inventoryForm.elements.name.value.trim();
  if (!typed && !lastFoundCid) {
    if (!quiet) paintDialogStorage(t('inventory.typeNameOrCas'));
    return;
  }
  const request = ++storageRequest;
  paintDialogStorage(t('storage.searching'));
  try {
    let cid = lastFoundCid;
    if (!cid) cid = (await pubchemProperties(typed))?.cid ?? null; // (pubchem.js)
    if (request !== storageRequest) return;
    if (!cid) {
      paintDialogStorage(t('components.notFound'));
      return;
    }
    const advice = await storageAdviceForCid(cid); // (storage-advice.js)
    if (request !== storageRequest || !inventoryDialog.open) return;
    lastFoundCid = cid;
    dialogStorage = advice;
    paintDialogStorage();
  } catch (error) {
    if (request === storageRequest) paintDialogStorage(t('storage.offline'));
  }
}

document.getElementById('btn-inventory-storage').addEventListener('click', () => recommendStorage());
inventoryForm.elements.smiles.addEventListener('input', paintDialogStructure);
// Another compound typed: the PubChem number found before is no longer valid
for (const field of ['name', 'cas']) {
  inventoryForm.elements[field].addEventListener('input', () => { lastFoundCid = null; });
}
inventoryDialog.addEventListener('close', () => { storageRequest++; });

// Looking without touching: the fields are locked and Save disappears
function setInventoryFormReadOnly(readOnly) {
  for (const element of inventoryForm.elements) {
    if (element.type === 'submit' || element.type === 'button') continue;
    if (element.tagName === 'SELECT') element.disabled = readOnly;
    else element.readOnly = readOnly;
  }
  inventoryForm.querySelector('[type="submit"]').hidden = readOnly;
  document.getElementById('btn-inventory-lookup').disabled = readOnly;
  document.getElementById('btn-inventory-draw').disabled = readOnly;
}

// "Look up": fills in name, structure, formula and MW from PubChem.
// It works with a NAME or with a CAS NUMBER (pubchem.js).
async function lookUpInventoryCompound() {
  const typed = inventoryForm.elements.cas.value.trim() || inventoryForm.elements.name.value.trim();
  if (!typed) {
    inventoryStatus.textContent = t('inventory.typeNameOrCas');
    return;
  }
  inventoryStatus.textContent = t('components.searching');
  try {
    const compound = await pubchemProperties(typed);
    if (!compound) {
      inventoryStatus.textContent = t('components.notFound');
      return;
    }
    if (compound.name && (looksLikeCas(typed) || !inventoryForm.elements.name.value.trim())) {
      inventoryForm.elements.name.value = compound.name;
    }
    inventoryForm.elements.smiles.value = compound.smiles ?? '';
    inventoryForm.elements.formula.value = compound.formula ?? '';
    inventoryForm.elements.mw.value = compound.mw ?? '';
    inventoryStatus.textContent = t('inventory.found', { name: compound.name || typed });
    paintDialogStructure(); // (v0.21) its drawing, on the right
    // The CAS number, if it was not typed, is looked up as well: it is the
    // safest way to find the bottle again
    if (!inventoryForm.elements.cas.value.trim()) {
      const cas = await pubchemCas(compound.cid);
      if (cas) inventoryForm.elements.cas.value = cas;
    }
    // (v0.21) and where to keep it (after the CAS: typing it above
    // forgets the number found, so it is written here)
    lastFoundCid = compound.cid;
    recommendStorage();
  } catch (error) {
    inventoryStatus.textContent = t('components.offline');
  }
}

// Reads the window and saves the entry
function saveInventoryItem() {
  const data = {};
  for (const field of ['name', 'cas', 'smiles', 'formula', 'mw', 'amount', 'minAmount', 'unit', 'location', 'supplier', 'notes']) {
    data[field] = inventoryForm.elements[field].value.trim();
  }
  // Which inventory it belongs to: mine ('' → the key is not written) or a group
  const belongsTo = inventoryForm.elements.notebookId.value;
  if (belongsTo) data.notebookId = belongsTo;
  else if (editingInventoryItem) delete editingInventoryItem.notebookId;
  // (v0.21) Where to keep it, if it was worked out in the window
  if (dialogStorage) data.storage = dialogStorage;
  if (!data.name && !data.cas && !data.smiles) {
    inventoryStatus.textContent = t('inventory.needsSomething');
    return false;
  }
  // If there is no formula or MW but there is a structure, they are
  // calculated here (structures.js), so the entry is complete offline too
  if (data.smiles && (!data.formula || !data.mw)) {
    const molecule = drawMolecule(data.smiles);
    if (molecule) {
      data.formula = data.formula || molecule.formula;
      data.mw = data.mw || String(molecularWeight(molecule.formula));
    }
  }
  data.modified = new Date().toISOString();

  if (editingInventoryItem) {
    // The structure changed → the properties are worked out again
    if (editingInventoryItem.smiles !== data.smiles) delete editingInventoryItem.properties;
    Object.assign(editingInventoryItem, data);
  } else {
    inventory.push({ id: newId(), created: new Date().toISOString(), ...data });
  }
  // It was moved to another inventory: that one is shown, so it is not "lost"
  if (belongsTo !== inventoryPlace) {
    inventoryPlace = belongsTo;
    localStorage.setItem(INVENTORY_PLACE_KEY, inventoryPlace);
  }
  saveInventory();
  paintInventory();
  return true;
}

inventoryForm.addEventListener('submit', (event) => {
  // method="dialog" closes the window by itself; if something is missing
  // we stop it so the message can be read
  if (!saveInventoryItem()) event.preventDefault();
});

document.getElementById('btn-inventory-lookup').addEventListener('click', lookUpInventoryCompound);
document.getElementById('btn-cancel-inventory').addEventListener('click', () => inventoryDialog.close());

document.getElementById('btn-delete-inventory').addEventListener('click', () => {
  if (!editingInventoryItem) return;
  if (!confirm(t('inventory.confirmDelete', { name: editingInventoryItem.name || '' }))) return;
  // splice and not "inventory = inventory.filter(…)": the synchronisation
  // holds this same list, so it must stay the same list (sync.js)
  inventory.splice(inventory.indexOf(editingInventoryItem), 1);
  recordDeletion('inventory', editingInventoryItem.id, editingInventoryItem); // also on the other devices (sync.js)
  saveInventory();
  inventoryDialog.close();
  paintInventory();
});

// ✎ Draw the structure with the finger (structure-editor.js)
document.getElementById('btn-inventory-draw').addEventListener('click', async () => {
  const smiles = await openStructureEditor(inventoryForm.elements.smiles.value.trim());
  if (smiles === null) return;
  inventoryForm.elements.smiles.value = smiles;
  paintDialogStructure();
  const molecule = drawMolecule(smiles);
  if (molecule) {
    inventoryForm.elements.formula.value = molecule.formula;
    inventoryForm.elements.mw.value = String(molecularWeight(molecule.formula));
  }
});

document.getElementById('btn-new-inventory').addEventListener('click', () => openInventoryDialog());
document.getElementById('btn-clear-inventory-filters').addEventListener('click', clearInventoryFilters);

// Searching and the number boxes: redraw the list while typing
let inventoryTimer;
for (const element of document.querySelectorAll('#view-inventory input')) {
  element.addEventListener('input', () => {
    clearTimeout(inventoryTimer);
    inventoryTimer = setTimeout(paintInventory, 250);
  });
}

// Names of the inventory offered while typing a compound in a reaction
// (components.js adds them to the suggestion list)
function inventorySuggestions(typedText) {
  const text = typedText.toLowerCase();
  return inventory
    .filter(item => item.name && item.name.toLowerCase().includes(text))
    .map(item => item.name)
    .slice(0, 5);
}


// -------------------------------------------------------------
// TAKING OUT OF THE INVENTORY WHAT A REACTION USED  (v0.20)
//
// In the ⋯ menu of a reaction: "Subtract from inventory". For each
// compound of the table it looks for its bottle (first by CAS, then by
// name, then by structure), works out how much was used IN THE UNIT OF
// THE BOTTLE and takes it away. Products are not touched: they are made,
// not spent.
//
// It always shows first what it is going to do, bottle by bottle, and
// nothing is changed until you accept.
// -------------------------------------------------------------

// The bottles this reaction may use: mine, and the ones of its group
const inventoryFor = (notebookId) =>
  inventory.filter(item => !placeOf(item) || placeOf(item) === notebookId);

// The bottle of a compound: the CAS number is the surest, then the name,
// then the structure.
function findInInventory(component, notebookId) {
  const here = inventoryFor(notebookId);
  const cas = (component.cas || '').trim();
  const name = (component.name || '').trim().toLowerCase();
  const smiles = (component.smiles || '').trim();
  return (cas && here.find(item => (item.cas || '').trim() === cas))
    || (name && here.find(item => (item.name || '').trim().toLowerCase() === name))
    || (smiles && here.find(item => (item.smiles || '').trim() === smiles))
    || null;
}

// How much of THIS bottle the compound used, in the unit of the bottle.
// A bottle in g or mg → the mass; in mL or L → the volume; in mol or mmol
// → the mmol. A bottle counted in "units" cannot be worked out.
function amountUsed(component, item) {
  const family = unitFamily(item.unit);
  const base = family === 'mass' ? parseFloat(component.mass)
    : family === 'volume' ? parseFloat(component.volume)
    : family === 'amount' ? parseFloat(component.mmol)
    : NaN;
  if (!Number.isFinite(base) || base <= 0) return null;
  return fromBaseUnits(base, item.unit);
}

// What would be taken from each bottle: [{ item, used, left }]
function inventoryUsedBy(experiment) {
  const lines = [];
  for (const component of experiment.components ?? []) {
    if (component.role === 'product') continue; // a product is made, not spent
    const item = findInInventory(component, experiment.notebookId);
    if (!item || !canEditInventoryItem(item)) continue;
    const used = amountUsed(component, item);
    if (used === null) continue;
    const have = parseFloat(item.amount);
    const line = lines.find(l => l.item === item);
    if (line) line.used += used; // the same bottle twice in one reaction
    else lines.push({ item, used, have: Number.isFinite(have) ? have : null });
  }
  // Two decimals are enough for a bottle, and they avoid 0.30000000000004
  for (const line of lines) {
    line.used = Math.round(line.used * 100) / 100;
    line.left = line.have === null ? null : Math.round((line.have - line.used) * 100) / 100;
  }
  return lines.filter(line => line.used > 0);
}

function useInventoryForCurrent() {
  if (!current) return;
  // What is on screen right now, even if it has not been saved yet
  const lines = inventoryUsedBy({ ...current, components: readComponents() }); // (components.js)
  if (!lines.length) {
    alert(t('inventory.useNothing'));
    return;
  }

  const unitName = (item) => INVENTORY_UNITS.includes(item.unit) ? t('unit.' + item.unit) : (item.unit ?? '');
  const text = lines.map(line => line.left === null
    ? t('inventory.useLineUnknown', { name: line.item.name, used: line.used, unit: unitName(line.item) })
    : t('inventory.useLine', {
      name: line.item.name, used: line.used, unit: unitName(line.item),
      have: line.have, left: line.left,
    })).join('\n');

  // It was already done once for this reaction: say so, do not forbid it
  const again = current.inventoryUsed
    ? t('inventory.useAgain', { date: formatDateTime(current.inventoryUsed) }) + '\n\n'
    : '';
  if (!confirm(again + t('inventory.useConfirm') + '\n\n' + text)) return;

  for (const line of lines) {
    if (line.left === null) continue; // the bottle has no amount written: nothing to take away
    line.item.amount = String(Math.max(0, line.left));
    line.item.modified = new Date().toISOString();
  }
  saveInventory();
  paintInventory();

  // Written down in the reaction, so next time it warns (and the other
  // devices of the group find out as well)
  current.inventoryUsed = new Date().toISOString();
  current.modified = current.inventoryUsed;
  putInList(current);   // (app.js)
  saveExperiments();    // (app.js)

  const low = lines.filter(line => isLowStock(line.item)).length;
  alert(t('inventory.useDone', { count: lines.length }) + (low ? '\n' + t('inventory.useDoneLow', { count: low }) : ''));
}

document.getElementById('btn-use-inventory').addEventListener('click', useInventoryForCurrent);
