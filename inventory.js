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
//  The inventory belongs to the ACCOUNT, not to a notebook: nobody else
//  sees it. Sharing one inventory with the whole group is the next step.
// =============================================================

const INVENTORY_KEY = 'reactrack-inventory';
let inventory = loadList(INVENTORY_KEY);

function saveInventory() {
  saveList(INVENTORY_KEY, inventory);
  scheduleSync(); // copy to the cloud in a few seconds, if signed in (sync.js)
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
  const text = inventorySearch.value.trim().toLowerCase();
  if (text) {
    const haystack = [item.name, item.cas, item.location, item.formula, item.supplier, item.notes]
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
  updateInventoryProperties(); // works out what is missing, in the background
  const found = inventory
    .filter(matchesInventoryFilters)
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));

  inventoryList.innerHTML = '';
  for (const item of found) {
    inventoryList.append(createInventoryCard(item));
  }
  document.getElementById('inventory-empty').hidden = inventory.length > 0;
  document.getElementById('inventory-no-matches').hidden = inventory.length === 0 || found.length > 0;
  document.getElementById('inventory-summary').textContent = inventory.length
    ? t('inventory.summary', { found: found.length, total: inventory.length })
    : '';
}

function createInventoryCard(item) {
  const header = create('div', 'card-header');
  header.append(create('strong', '', item.name || t('inventory.noName')));
  const badges = create('span', 'card-status');
  const amount = amountText(item);
  if (amount) badges.append(create('span', 'status-badge badge-amount', amount));
  header.append(badges);

  // Second line: place, CAS and formula
  const details = [];
  if (item.location) details.push(withIcon('pin', item.location)); // (icons.js)
  if (item.cas) details.push('CAS ' + item.cas);
  if (item.formula) details.push(item.formula);
  if (item.supplier) details.push(item.supplier);

  const card = create('li', 'card');
  card.append(header, joinParts(create('div', 'muted'), details));

  // What the app worked out from the structure (only if it is known)
  const properties = item.properties;
  if (properties?.carbons !== undefined) {
    const line = create('div', 'muted small');
    line.textContent = t('inventory.structureLine', {
      carbons: properties.carbons, sp3: properties.sp3 ?? 0,
      sp2: properties.sp2 ?? 0, sp: properties.sp ?? 0,
    });
    card.append(line);
    if (properties.groups?.length) {
      const groupLine = create('div', 'tag-line');
      for (const group of properties.groups) {
        groupLine.append(create('span', 'tag', t('group.' + group)));
      }
      card.append(groupLine);
    }
  }
  if (item.notes) card.append(create('div', 'muted small', item.notes));

  onCardActivate(card, () => openInventoryDialog(item)); // (app.js)
  return card;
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
  for (const field of ['name', 'cas', 'smiles', 'formula', 'mw', 'amount', 'location', 'supplier', 'notes']) {
    inventoryForm.elements[field].value = item?.[field] ?? '';
  }
  inventoryForm.elements.unit.value = item?.unit ?? 'g';
  document.getElementById('btn-delete-inventory').hidden = !item;
  inventoryStatus.textContent = '';
  inventoryDialog.showModal();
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
    // The CAS number, if it was not typed, is looked up as well: it is the
    // safest way to find the bottle again
    if (!inventoryForm.elements.cas.value.trim()) {
      const cas = await pubchemCas(compound.cid);
      if (cas) inventoryForm.elements.cas.value = cas;
    }
  } catch (error) {
    inventoryStatus.textContent = t('components.offline');
  }
}

// Reads the window and saves the entry
function saveInventoryItem() {
  const data = {};
  for (const field of ['name', 'cas', 'smiles', 'formula', 'mw', 'amount', 'unit', 'location', 'supplier', 'notes']) {
    data[field] = inventoryForm.elements[field].value.trim();
  }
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
