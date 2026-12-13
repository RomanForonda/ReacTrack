// =============================================================
//  ReacTrack · components.js
//  The "Reagents and solvents" table of the experiment.
//  Each row is a COMPONENT of the reaction with a role:
//  reactant, catalyst, solvent or product.
//
//  Columns: compound (name + SMILES) · MW · mass · mmol · eq · mL · density · M · role
//
//  Calculations (scale = mmol of the limiting reagent):
//    mmol = eq × scale     mass (mg) = mmol × MW     mL = mass / 1000 / density
//  Reagents in solution (e.g. n-BuLi 2.5 M): with a concentration "M" the
//  volume is calculated from it instead:  mL = mmol / M   (1 M = 1 mmol/mL)
//  You can type in mass, mmol, eq or mL: the app calculates the rest from
//  the last one you typed (it stores it as the row's "source").
//  Products: type the mass obtained → mmol → yield. The yield takes into
//  account the purity (%) and the mol of product per mol of limiting reagent.
// =============================================================

const componentsBody = document.getElementById('components-body');

// Possible roles (their visible names are in i18n.js: role.reactant, …)
const ROLES = ['reactant', 'catalyst', 'solvent', 'product'];

// Data PubChem does not give easily: density (g/mL, 20-25 °C) and a
// short name for the scheme. The key is the PubChem CID.
// When the short name depends on the language: { en: '…', es: '…' }.
// Add here the liquids you use often.
const KNOWN_LIQUIDS = {
  962:   { short: 'H₂O',    density: 1.000 }, // water
  887:   { short: 'MeOH',   density: 0.792 },
  702:   { short: 'EtOH',   density: 0.789 },
  3776:  { short: 'iPrOH',  density: 0.786 },
  8028:  { short: 'THF',    density: 0.889 },
  6344:  { short: 'DCM',    density: 1.326 },
  6212:  { short: 'CHCl₃',  density: 1.489 },
  180:   { short: { en: 'acetone', es: 'acetona' },   density: 0.784 },
  6342:  { short: 'MeCN',   density: 0.786 },
  6228:  { short: 'DMF',    density: 0.944 },
  679:   { short: 'DMSO',   density: 1.100 },
  1140:  { short: { en: 'toluene', es: 'tolueno' },   density: 0.867 },
  241:   { short: { en: 'benzene', es: 'benceno' },   density: 0.876 },
  8058:  { short: { en: 'hexane', es: 'hexano' },     density: 0.655 },
  8857:  { short: { en: 'EtOAc', es: 'AcOEt' },       density: 0.902 },
  3283:  { short: 'Et₂O',   density: 0.713 },
  31275: { short: { en: 'dioxane', es: 'dioxano' },   density: 1.033 },
  1049:  { short: { en: 'pyridine', es: 'piridina' }, density: 0.982 },
  176:   { short: 'AcOH',   density: 1.049 },
  8471:  { short: 'Et₃N',   density: 0.726 },
  81531: { short: 'DIPEA',  density: 0.742 },
};


// -------------------------------------------------------------
// TABLE ROWS
// -------------------------------------------------------------

// Options of the role selector, built from ROLES
// (data-i18n: translatePage() writes their text in the current language)
const ROLE_OPTIONS = ROLES
  .map(role => `<option value="${role}" data-i18n="role.${role}"></option>`)
  .join('');

// innerHTML is safe here because we wrote this HTML ourselves;
// the user's values are put in afterwards with .value
const COMPONENT_ROW_HTML = `
  <td>
    <input class="c-name" data-i18n-placeholder="components.namePlaceholder" list="pubchem-suggestions" autocomplete="off">
    <span class="smiles-row">
      <input class="c-smiles" placeholder="SMILES" autocomplete="off" spellcheck="false">
      <button type="button" class="c-draw" data-i18n-title="components.draw">✎</button>
    </span>
    <div class="c-info muted"></div>
    <div class="c-product">
      <label class="mini"><span data-i18n="components.purity">Purity %</span>
        <input class="c-purity" type="number" step="any" min="0" max="100" inputmode="decimal" placeholder="100"></label>
      <label class="mini"><span data-i18n="components.stoich">mol / mol lim.</span>
        <input class="c-stoich" type="number" step="any" min="0" inputmode="decimal" placeholder="1"></label>
    </div>
    <div class="c-extra"><span class="c-ghs"></span><span class="c-yield"></span></div>
  </td>
  <td><input class="c-mw" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-mass" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-mmol" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-equiv" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-volume" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-density" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-concentration" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><select class="c-role">${ROLE_OPTIONS}</select></td>
  <td><button type="button" class="btn-remove" data-i18n-title="components.removeRow">✕</button></td>
`;

// The numeric fields of a row: data name → class of its <input>
const NUMBER_FIELDS = {
  mw: '.c-mw', mass: '.c-mass', mmol: '.c-mmol', equiv: '.c-equiv',
  volume: '.c-volume', density: '.c-density', concentration: '.c-concentration',
  purity: '.c-purity', stoich: '.c-stoich', // these two only for products
};

// Which value becomes the row's "source" when you type in each field
const SOURCE_BY_CLASS = { 'c-mass': 'mass', 'c-mmol': 'mmol', 'c-equiv': 'equiv', 'c-volume': 'volume' };

// Adds a row to the table with a component's data.
function addComponentRow(component = {}) {
  const row = document.createElement('tr');
  row.innerHTML = COMPONENT_ROW_HTML;
  translatePage(row); // texts of the new row in the current language (i18n.js)
  row.querySelector('.c-name').value = component.name ?? '';
  row.querySelector('.c-smiles').value = component.smiles ?? '';
  for (const [field, selector] of Object.entries(NUMBER_FIELDS)) {
    row.querySelector(selector).value = component[field] ?? '';
  }
  row.querySelector('.c-role').value = component.role ?? 'reactant';
  row.dataset.role = row.querySelector('.c-role').value; // styles.css colours the row by role
  row.dataset.source = component.source ?? defaultSource(component);

  // Data without a visible field is "attached" to the row (row.dataset)
  if (component.cid) row.dataset.cid = component.cid;
  if (component.formula) row.dataset.formula = component.formula;
  if (component.ghs) row.dataset.ghs = JSON.stringify(component.ghs);

  componentsBody.append(row);
  paintCompoundInfo(row);
  paintSafety(row);
  return row;
}

// If a component does not say which value to start from, pick a sensible one.
function defaultSource(c) {
  if (c.role === 'product') return 'mass';
  if (c.role === 'solvent') return 'volume';
  if (c.equiv) return 'equiv';
  if (c.mass) return 'mass';
  if (c.volume) return 'volume';
  return 'equiv';
}

// Reads a row and returns the component as an object.
function readComponent(row) {
  const component = {
    role: row.querySelector('.c-role').value,
    name: row.querySelector('.c-name').value.trim(),
    smiles: row.querySelector('.c-smiles').value.trim(),
    cid: row.dataset.cid ?? '',
    formula: row.dataset.formula ?? '',
    source: row.dataset.source,
  };
  for (const [field, selector] of Object.entries(NUMBER_FIELDS)) {
    component[field] = row.querySelector(selector).value;
  }
  if (row.dataset.ghs) component.ghs = JSON.parse(row.dataset.ghs);
  return component;
}

// All the components in the table (empty rows are ignored).
function readComponents() {
  return [...componentsBody.rows]
    .map(readComponent)
    .filter(c => c.name || c.smiles || c.mw || c.mass || c.mmol || c.equiv || c.volume);
}


// -------------------------------------------------------------
// CALCULATIONS
// -------------------------------------------------------------

// Number → text with at most "decimals" decimals ("" if it cannot be calculated).
// Example: formatNumber(318.3600001, 2) → "318.36"
function formatNumber(value, decimals) {
  return Number.isFinite(value) ? String(Number(value.toFixed(decimals))) : '';
}

// Calculates mass, mmol, eq and mL of a component from its "source".
// It does not change the original object: it returns a new one.
function calculateComponent(c, scale) {
  const mw = parseFloat(c.mw);
  const density = parseFloat(c.density);
  const concentration = parseFloat(c.concentration); // mol/L = mmol/mL
  const isSolution = concentration > 0;
  let mass = parseFloat(c.mass);
  let mmol = parseFloat(c.mmol);
  let equiv = parseFloat(c.equiv);
  let volume = parseFloat(c.volume);

  // Volume (mL): from the concentration if it is a solution, otherwise from the density
  const volumeOf = (mass, mmol) =>
    isSolution ? mmol / concentration    // mmol / (mmol/mL) = mL
               : mass / 1000 / density;  // mg → g, and g / (g/mL) = mL

  switch (c.source) {
    case 'equiv':
      mmol = equiv * scale;
      mass = mmol * mw;                 // mmol × g/mol = mg
      volume = volumeOf(mass, mmol);
      break;
    case 'mmol':
      mass = mmol * mw;
      equiv = mmol / scale;
      volume = volumeOf(mass, mmol);
      break;
    case 'mass':
      mmol = mass / mw;
      equiv = mmol / scale;
      volume = volumeOf(mass, mmol);
      break;
    case 'volume':
      if (isSolution) {
        mmol = volume * concentration;
        mass = mmol * mw;               // mass of the reagent inside that volume
      } else {
        mass = volume * density * 1000;
        mmol = mass / mw;
      }
      equiv = mmol / scale;
      break;
  }
  const result = {
    ...c,
    mass: formatNumber(mass, 2),
    mmol: formatNumber(mmol, 3),
    equiv: formatNumber(equiv, 3),
    volume: formatNumber(volume, 3),
  };
  result[c.source] = c[c.source]; // what you typed yourself is not touched
  return result;
}

// Multiplies the amounts by "factor" (to duplicate at another scale).
// Equivalents do not change; products are left without results.
function scaleComponents(components, factor) {
  return components.map(c => {
    if (c.role === 'product') {
      return { ...c, mass: '', mmol: '', equiv: '', volume: '', source: 'mass' };
    }
    return {
      ...c,
      mass: formatNumber(parseFloat(c.mass) * factor, 2),
      mmol: formatNumber(parseFloat(c.mmol) * factor, 3),
      volume: formatNumber(parseFloat(c.volume) * factor, 3),
    };
  });
}

// Yield (%) of a product = pure mmol obtained / theoretical mmol.
//   pure mmol        = mmol × purity / 100        (purity empty = 100 %)
//   theoretical mmol = scale × stoich             (stoich = mol of product per
//                                                   mol of limiting reagent; empty = 1)
// As equiv = mmol / scale, this is: equiv × purity / 100 / stoich × 100.
function componentYield(component) {
  const purity = parseFloat(component.purity) || 100;
  const stoich = parseFloat(component.stoich) || 1;
  return parseFloat(component.equiv) * (purity / 100) / stoich * 100;
}

// Theoretical mass (mg) of a product: scale × stoich × MW
function theoreticalMass(component, scale) {
  return scale * (parseFloat(component.stoich) || 1) * parseFloat(component.mw);
}

// Recalculates the whole table and the totals. Called on every change.
function recalculateComponents() {
  const scale = parseFloat(form.elements.scale.value);

  for (const row of componentsBody.rows) {
    const calculated = calculateComponent(readComponent(row), scale);
    for (const [field, selector] of Object.entries(NUMBER_FIELDS)) {
      if (field !== calculated.source) row.querySelector(selector).value = calculated[field];
    }
    // Below the name of each product: yield and theoretical mass
    const texts = [];
    if (calculated.role === 'product') {
      const yieldPercent = componentYield(calculated);
      const theory = theoreticalMass(calculated, scale);
      if (Number.isFinite(yieldPercent)) texts.push(t('components.yield', { value: yieldPercent.toFixed(1) }));
      if (Number.isFinite(theory)) texts.push(t('components.theory', { value: formatNumber(theory, 1) }));
    }
    row.querySelector('.c-yield').textContent = texts.join(' · ');
  }

  // Concentration = mmol of limiting reagent / total mL = mol/L (M).
  // Total mL = solvents + reagents added as solutions (their solvent counts too).
  const solventVolume = readComponents()
    .filter(c => c.role === 'solvent' || parseFloat(c.concentration) > 0)
    .reduce((sum, c) => sum + (parseFloat(c.volume) || 0), 0); // empty counts as 0
  const concentration = scale / solventVolume;
  document.getElementById('concentration').textContent =
    Number.isFinite(concentration) && concentration > 0 ? concentration.toFixed(3) + ' M' : '—';

  paintHazardSummary();
}


// -------------------------------------------------------------
// PUBCHEM: data and safety
// -------------------------------------------------------------

// Below the name: formula (with a link to PubChem if it came from there) or a message.
function paintCompoundInfo(row, message) {
  const info = row.querySelector('.c-info');
  info.innerHTML = '';
  if (message) {
    info.textContent = message;
    return;
  }
  const { cid, formula } = row.dataset;
  if (cid) {
    const link = create('a', '', `${formula} · PubChem ↗`);
    link.href = pubchemLink(cid);
    link.target = '_blank'; // open in another tab
    link.rel = 'noopener';
    info.append(link);
  } else if (formula) {
    info.textContent = t('components.fromSmiles', { formula });
  }
}

// Hazard pictograms of the row. Tapping them opens the safety section
// in PubChem; hovering with the mouse shows the H statements.
function paintSafety(row) {
  const box = row.querySelector('.c-ghs');
  box.innerHTML = '';
  const safety = row.dataset.ghs ? JSON.parse(row.dataset.ghs) : null;
  if (!safety || safety.pictograms.length === 0) return;

  const link = create('a', 'pictograms');
  link.href = pubchemLink(row.dataset.cid) + '#section=Safety-and-Hazards';
  link.target = '_blank';
  link.rel = 'noopener';
  link.title = safety.statements.join('\n');
  for (const code of safety.pictograms) {
    link.append(createPictogram(code));
  }
  if (safety.signal) {
    link.append(create('span', 'signal', t('signal.' + safety.signal)));
  }
  box.append(link);
}

function createPictogram(code) {
  const image = create('img', 'ghs');
  image.src = `lib/ghs/${code}.svg`;
  image.alt = t('ghs.' + code);
  image.title = t('ghs.' + code);
  return image;
}

// Below the table: all the hazards of the reaction together.
function paintHazardSummary() {
  const summary = document.getElementById('hazard-summary');
  const codes = new Set(readComponents().flatMap(c => c.ghs?.pictograms ?? []));
  summary.innerHTML = '';
  summary.hidden = codes.size === 0;
  if (codes.size === 0) return;

  summary.append(create('strong', '', t('components.hazards')));
  for (const code of [...codes].sort()) {
    const item = create('span', 'hazard');
    item.append(createPictogram(code), t('ghs.' + code));
    summary.append(item);
  }
}

// Asks PubChem for the safety data of the row's compound (if it has a CID).
async function loadSafety(row) {
  const cid = row.dataset.cid;
  if (!cid) return;
  try {
    const safety = await pubchemSafety(cid);
    if (row.dataset.cid !== cid) return; // the row changed while we were waiting
    row.dataset.ghs = JSON.stringify(safety);
    paintSafety(row);
    paintHazardSummary();
  } catch (error) {
    // Offline: it will be tried again the next time the reaction is opened
  }
}

// When a reaction is opened: look up the safety data of the compounds that
// do not have it yet (e.g. added with earlier versions of the app).
async function loadMissingSafety() {
  for (const row of [...componentsBody.rows]) {
    if (row.dataset.cid && !row.dataset.ghs) {
      await loadSafety(row); // one at a time, so as not to overload PubChem
    }
  }
}

// Asks PubChem about the row's compound and fills in MW, formula,
// SMILES, density (if it is a known liquid) and safety.
async function lookUpInPubchem(row) {
  const nameField = row.querySelector('.c-name');
  const name = nameField.value.trim();

  // If you typed the SMILES yourself (it did not come from PubChem), the name is
  // just a label: we do not search, so your structure is not replaced by another.
  // (To search PubChem, clear the SMILES first.)
  const smilesTypedByHand = !row.dataset.cid && row.querySelector('.c-smiles').value.trim();
  if (smilesTypedByHand) return;

  // The name has changed: the previous PubChem data is no longer valid
  delete row.dataset.cid;
  delete row.dataset.ghs;
  paintSafety(row);
  if (!name) {
    paintCompoundInfo(row);
    return;
  }

  paintCompoundInfo(row, t('components.searching'));
  try {
    const compound = await pubchemProperties(name);
    // If the name changed again while we were waiting, ignore this answer
    if (nameField.value.trim() !== name) return;

    if (!compound) {
      paintCompoundInfo(row, t('components.notFound'));
      return;
    }
    row.dataset.cid = compound.cid;
    row.dataset.formula = compound.formula;
    row.querySelector('.c-smiles').value = compound.smiles;
    row.querySelector('.c-mw').value = compound.mw;
    const liquid = KNOWN_LIQUIDS[compound.cid];
    if (liquid) row.querySelector('.c-density').value = liquid.density;

    paintCompoundInfo(row);
    recalculateComponents();
    drawScheme();
    hasUnsavedChanges = true;
    loadSafety(row);
  } catch (error) {
    paintCompoundInfo(row, t('components.offline'));
  }
}

// When a SMILES is typed or pasted by hand: calculate formula and MW.
function updateFromSmiles(row) {
  const smiles = row.querySelector('.c-smiles').value.trim();
  delete row.dataset.cid; // it is no longer (necessarily) the PubChem compound
  delete row.dataset.formula;
  delete row.dataset.ghs;
  paintSafety(row);

  if (smiles) {
    const molecule = drawMolecule(smiles);
    if (!molecule) {
      paintCompoundInfo(row, t('components.invalidSmiles'));
      return;
    }
    row.dataset.formula = molecule.formula;
    const mw = molecularWeight(molecule.formula);
    if (Number.isFinite(mw)) {
      row.querySelector('.c-mw').value = mw;
    }
  }
  paintCompoundInfo(row);
  recalculateComponents();
  drawScheme();
}

// Redraws the texts of every row (after changing the language).
function repaintComponentTexts() {
  for (const row of componentsBody.rows) {
    paintCompoundInfo(row);
    paintSafety(row);
  }
  recalculateComponents();
}


// -------------------------------------------------------------
// TABLE EVENTS
// -------------------------------------------------------------

document.getElementById('btn-add-component').addEventListener('click', () => {
  addComponentRow();
  hasUnsavedChanges = true;
});

// When typing in mass, mmol, eq or mL, that value becomes the row's "source".
componentsBody.addEventListener('input', (event) => {
  const row = event.target.closest('tr');
  const source = SOURCE_BY_CLASS[event.target.classList[0]];
  if (!source) return;
  row.dataset.source = source;

  // Shortcut: if you weigh the 1 eq reactant (the limiting one), its amount
  // becomes the scale of the reaction and everything else is recalculated.
  const component = readComponent(row);
  if (component.role === 'reactant' && parseFloat(component.equiv) === 1 && source !== 'equiv') {
    const calculated = calculateComponent({ ...component, source }, NaN);
    if (Number.isFinite(parseFloat(calculated.mmol))) {
      form.elements.scale.value = calculated.mmol;
    }
  }
  // (recalculateComponents() is called afterwards by the general listener in app.js)
});

componentsBody.addEventListener('change', (event) => {
  const row = event.target.closest('tr');
  const className = event.target.classList[0];
  if (className === 'c-name') lookUpInPubchem(row);
  if (className === 'c-smiles') updateFromSmiles(row);
  if (className === 'c-role') {
    row.dataset.role = event.target.value;
    // A solvent is measured in mL; a product, by its mass
    if (event.target.value === 'solvent') row.dataset.source = 'volume';
    if (event.target.value === 'product') row.dataset.source = 'mass';
    recalculateComponents();
    drawScheme();
  }
});

// "✎" button → draw the structure with the editor (structure-editor.js)
componentsBody.addEventListener('click', async (event) => {
  if (!event.target.classList.contains('c-draw')) return;
  const row = event.target.closest('tr');
  const smilesField = row.querySelector('.c-smiles');
  const smiles = await openStructureEditor(smilesField.value.trim());
  if (smiles === null) return; // cancelled
  smilesField.value = smiles;
  updateFromSmiles(row); // formula, MW and scheme from the drawn structure
  hasUnsavedChanges = true;
});

// While typing a name → ask PubChem for suggestions.
let suggestionTimer;
componentsBody.addEventListener('input', (event) => {
  if (!event.target.classList.contains('c-name')) return;
  const typedText = event.target.value.trim();
  clearTimeout(suggestionTimer);
  if (typedText.length < 3) return;

  // Wait 300 ms without typing before asking, so as not to overload PubChem.
  suggestionTimer = setTimeout(async () => {
    try {
      const names = await pubchemSuggestions(typedText);
      const list = document.getElementById('pubchem-suggestions');
      list.innerHTML = '';
      for (const name of names) {
        list.append(new Option('', name)); // <option value="name">
      }
    } catch (error) {
      // Offline: there are simply no suggestions.
    }
  }, 300);
});
