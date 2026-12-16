// =============================================================
//  ReacTrack · components.js
//  The "Reagents and solvents" table of the experiment.
//  Each row is a COMPONENT of the reaction with a role:
//  reactant, catalyst, solvent or product.
//
//  Columns: compound (name + SMILES) · MW · mass · mmol · eq · mL · density · M · role
//
//  LIMITING REAGENT: one reactant is marked as "limiting" (round button).
//  It is always 1 eq, and its mmol are the SCALE of the reaction. You type
//  its mass, mmol or mL; the scale comes out of that (it is not typed).
//
//  Calculations (scale = mmol of the limiting reagent):
//    mmol = eq × scale     mass (mg) = mmol × MW     mL = mass / 1000 / density
//  Reagents in solution (e.g. n-BuLi 2.5 M): with a concentration "M" the
//  volume is calculated from it instead:  mL = mmol / M   (1 M = 1 mmol/mL)
//  Solvents with a concentration "M": it is the FINAL concentration of the
//  reaction, so  mL of solvent = scale / M − mL already added in solutions.
//  You can type in mass, mmol, eq or mL: the app calculates the rest from
//  the last one you typed (it stores it as the row's "source").
//  Products: type the mass obtained → mmol → yield and theoretical mass.
// =============================================================

const componentsBody = document.getElementById('components-body');

// Possible roles (their visible names are in i18n.js: role.reactant, …).
// "base" counts like a reactant for the calculations (it is used in
// equivalents), but it is written above the arrow of the scheme, as the
// catalyst is, because it is not part of the skeleton of the product.
const ROLES = ['reactant', 'base', 'catalyst', 'solvent', 'product'];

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
// Each cell has its small title on top ("cell-label"), in every row.
// Numbers: inputmode="decimal" (number keyboard; "1,5" also works: decimal.js)
// On the PHONE each row is a card that can be folded: folded, it shows only
// ".c-row-summary" (name and amounts); tapping it shows all the fields.
// (role="button" and not <button>: it must also work in a closed reaction,
// where every <button> of the table is disabled)
const COMPONENT_ROW_HTML = `
  <td>
    <div class="c-row-summary" role="button" tabindex="0" data-i18n-title="components.openRow">
      <strong class="c-row-name"></strong>
      <span class="c-row-data muted"></span>
    </div>
    <div class="c-row-close" role="button" tabindex="0" data-i18n-title="components.closeRow">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>
    </div>
    <span class="cell-label" data-i18n="components.compound">Compound</span>
    <input class="c-name" data-i18n-placeholder="components.namePlaceholder" list="pubchem-suggestions" autocomplete="off">
    <span class="smiles-row">
      <input class="c-smiles" placeholder="SMILES" aria-label="SMILES" autocomplete="off" spellcheck="false">
      <button type="button" class="c-draw" data-i18n-title="components.draw">${iconHtml('pencil')}</button>
    </span>
    <div class="c-info muted"></div>
    <div class="c-extra"><span class="c-ghs"></span><span class="c-yield"></span></div>
  </td>
  <td><span class="cell-label" data-i18n-html="components.mw"></span>
    <input class="c-mw" inputmode="decimal" autocomplete="off"></td>
  <td><span class="cell-label" data-i18n="components.purity">Purity (%)</span>
    <input class="c-purity" inputmode="decimal" autocomplete="off" placeholder="100"></td>
  <td><span class="cell-label" data-i18n-html="components.mass"></span>
    <input class="c-mass" inputmode="decimal" autocomplete="off"></td>
  <td><span class="cell-label">mmol</span>
    <input class="c-mmol" inputmode="decimal" autocomplete="off"></td>
  <td><span class="cell-label" data-i18n="components.equiv"></span>
    <input class="c-equiv" inputmode="decimal" autocomplete="off">
    <!-- Only one reactant can be the limiting one: all the buttons share name="limiting" -->
    <label class="c-limiting-label"><input type="radio" name="limiting" class="c-limiting">
      <span data-i18n="components.limiting">limiting</span></label></td>
  <td><span class="cell-label" data-i18n-html="components.volume"></span>
    <input class="c-volume" inputmode="decimal" autocomplete="off"></td>
  <td><span class="cell-label" data-i18n-html="components.density"></span>
    <input class="c-density" inputmode="decimal" autocomplete="off"></td>
  <td><span class="cell-label" data-i18n-html="components.concentration"></span>
    <input class="c-concentration" inputmode="decimal" autocomplete="off"></td>
  <td><span class="cell-label" data-i18n="components.role"></span>
    <select class="c-role">${ROLE_OPTIONS}</select></td>
  <td><span class="cell-label">&nbsp;</span>
    <button type="button" class="btn-remove" data-i18n-title="components.removeRow">${iconHtml('close')}</button></td>
`;

// The numeric fields of a row: data name → class of its <input>
const NUMBER_FIELDS = {
  mw: '.c-mw', purity: '.c-purity', mass: '.c-mass', mmol: '.c-mmol', equiv: '.c-equiv',
  volume: '.c-volume', density: '.c-density', concentration: '.c-concentration',
};

// Which value becomes the row's "source" when you type in each field
const SOURCE_BY_CLASS = { 'c-mass': 'mass', 'c-mmol': 'mmol', 'c-equiv': 'equiv', 'c-volume': 'volume' };

// Adds a row to the table with a component's data.
function addComponentRow(component = {}) {
  const row = document.createElement('tr');
  row.innerHTML = COMPONENT_ROW_HTML;
  translatePage(row); // texts of the new row in the current language (i18n.js)
  // Each field gets the name of its column (the small text above it), so a
  // screen reader says "Mass (mg)" and not just "edit text"
  for (const cell of row.querySelectorAll('td')) {
    const label = cell.querySelector('.cell-label')?.textContent.trim();
    const field = cell.querySelector('input:not([type="radio"]), select');
    if (label && field) field.setAttribute('aria-label', label);
  }
  row.querySelector('.c-name').value = component.name ?? '';
  row.querySelector('.c-smiles').value = component.smiles ?? '';
  for (const [field, selector] of Object.entries(NUMBER_FIELDS)) {
    row.querySelector(selector).value = component[field] ?? '';
  }
  row.querySelector('.c-role').value = component.role ?? 'reactant';
  row.dataset.role = row.querySelector('.c-role').value; // styles.css colours the row by role
  row.dataset.source = component.source ?? defaultSource(component);
  row.querySelector('.c-limiting').checked = Boolean(component.limiting);

  // Data without a visible field is "attached" to the row (row.dataset)
  if (component.cid) row.dataset.cid = component.cid;
  if (component.cas) row.dataset.cas = component.cas;
  if (component.formula) row.dataset.formula = component.formula;
  if (component.ghs) row.dataset.ghs = JSON.stringify(component.ghs);

  // Phone: a compound that already has a name starts folded (only its
  // summary); a new, empty row starts open, ready to type
  row.classList.toggle('row-open', !component.name && !component.smiles);

  componentsBody.append(row);
  paintCompoundInfo(row);
  paintSafety(row);
  paintRowSummary(row);
  return row;
}

// Amounts of a compound in one short text, depending on its role:
//   reactant / catalyst: "1.2 eq · 2.4 mmol · 245 mg · 0.96 mL"
//   solvent: "4 mL · 0.5 M"        product: "245 mg · 78 %"
// (also used by the folded "Reagents and solvents" section: sections.js)
function componentSummary(c) {
  const parts = [t('role.' + c.role)];
  const add = (value, unit) => {
    if (value !== '' && Number.isFinite(parseFloat(value))) parts.push(`${value} ${unit}`);
  };
  if (c.role === 'product') {
    add(c.mass, 'mg');
    const yieldPercent = componentYield(c);
    if (Number.isFinite(yieldPercent)) parts.push(yieldPercent.toFixed(0) + ' %');
  } else if (c.role === 'solvent') {
    add(c.volume, 'mL');
    add(c.concentration, 'M');
  } else {
    add(c.equiv, 'eq');
    add(c.mmol, 'mmol');
    add(c.mass, 'mg');
    // mL only means something for liquids and solutions
    if (parseFloat(c.density) > 0 || parseFloat(c.concentration) > 0) add(c.volume, 'mL');
  }
  // The purity is only worth saying when it is not 100 %
  if (purityFactor(c) < 1) parts.push(c.purity + ' %');
  if (c.limiting) parts.push(t('components.limiting'));
  return parts.join(' · ');
}

// The text of the folded card (phone): name on top, amounts below
function paintRowSummary(row) {
  const component = readComponent(row);
  row.querySelector('.c-row-name').textContent =
    component.name || component.smiles || t('components.newCompound');
  row.querySelector('.c-row-data').textContent = componentSummary(component);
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
    cas: row.dataset.cas ?? '',
    formula: row.dataset.formula ?? '',
    source: row.dataset.source,
  };
  for (const [field, selector] of Object.entries(NUMBER_FIELDS)) {
    component[field] = row.querySelector(selector).value;
  }
  if (row.querySelector('.c-limiting').checked) component.limiting = true;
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
// Small amounts keep at least 3 significant figures, so a catalyst does not
// show "0": formatNumber(0.0005, 3) → "0.0005" (and not "0.001" or "0").
function formatNumber(value, decimals) {
  if (!Number.isFinite(value)) return '';
  const fixed = Number(value.toFixed(decimals));
  if (value !== 0 && Math.abs(value) < 1 && Math.abs(value) >= 1e-6) {
    const significant = Number(value.toPrecision(3));
    if (Math.abs(significant - value) < Math.abs(fixed - value)) return String(significant);
  }
  return String(fixed);
}

// Purity as a factor: 95 (%) → 0.95. Empty, 0 or a strange value → 1 (pure).
// It is never above 1: a bottle cannot be "better than pure".
function purityFactor(c) {
  const purity = parseFloat(c.purity);
  if (!Number.isFinite(purity) || purity <= 0) return 1;
  return Math.min(purity, 100) / 100;
}

// Calculates mass, mmol, eq and mL of a component from its "source".
// It does not change the original object: it returns a new one.
function calculateComponent(c, scale) {
  const mw = parseFloat(c.mw);
  // PURITY (%): what is written on the bottle. 100 % (or empty) = pure.
  //  - the MASS is what you weigh, impurity included;
  //  - the mmol are the real ones, of the compound itself.
  // So a reagent at 70 % needs 1 / 0.70 = 1.43 times more mass.
  // (In a solution the concentration already says how much there is, so
  // the purity is not used there.)
  const purity = purityFactor(c);
  const density = parseFloat(c.density);
  const concentration = parseFloat(c.concentration); // mol/L = mmol/mL
  // A reagent with a concentration is a solution (e.g. n-BuLi 2.5 M).
  // (In a solvent the concentration means something else: see recalculateComponents.)
  const isSolution = concentration > 0 && c.role !== 'solvent';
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
      mass = mmol * mw / purity;        // mmol × g/mol = mg (and more if impure)
      volume = volumeOf(mass, mmol);
      break;
    case 'mmol':
      mass = mmol * mw / purity;
      equiv = mmol / scale;
      volume = volumeOf(mass, mmol);
      break;
    case 'mass':
      mmol = mass * purity / mw;        // of the weighed mass, only the pure part reacts
      equiv = mmol / scale;
      volume = volumeOf(mass, mmol);
      break;
    case 'volume':
      if (isSolution) {
        mmol = volume * concentration;
        mass = mmol * mw;               // mass of the reagent inside that volume
      } else {
        mass = volume * density * 1000;
        mmol = mass * purity / mw;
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

// Yield (%) of a product = mmol obtained / mmol of limiting reagent × 100.
// As equiv = mmol / scale, this is simply: equiv × 100.
function componentYield(component) {
  return parseFloat(component.equiv) * 100;
}

// Theoretical mass (mg) of a product: scale × MW
// (1 mol of product per mol of limiting reagent)
function theoreticalMass(component, scale) {
  return scale * parseFloat(component.mw);
}

// -------------------------------------------------------------
// LIMITING REAGENT
// -------------------------------------------------------------

// Makes sure exactly one reactant is marked as limiting, and marks its row.
// If none is marked (new reaction, or one saved by an older version), it picks:
//   1) the reactant with 1 eq, 2) the one whose mmol are the old scale,
//   3) the first reactant.
function ensureLimiting() {
  const reactantRows = [...componentsBody.rows].filter(row => row.dataset.role === 'reactant');
  for (const row of componentsBody.rows) {
    if (row.dataset.role !== 'reactant') row.querySelector('.c-limiting').checked = false;
  }
  let limitingRow = reactantRows.find(row => row.querySelector('.c-limiting').checked);
  if (!limitingRow && reactantRows.length) {
    const oldScale = parseFloat(form.elements.scale.value);
    limitingRow =
      reactantRows.find(row => parseFloat(row.querySelector('.c-equiv').value) === 1) ??
      reactantRows.find(row => Math.abs(parseFloat(row.querySelector('.c-mmol').value) - oldScale) < 1e-6) ??
      reactantRows[0];
    limitingRow.querySelector('.c-limiting').checked = true;
  }
  for (const row of componentsBody.rows) {
    const isLimiting = row === limitingRow;
    row.classList.toggle('is-limiting', isLimiting);
    row.querySelector('.c-equiv').readOnly = isLimiting; // always 1 eq
  }
  return limitingRow ?? null;
}

// The scale (mmol of the limiting reagent) comes from what is typed in its row:
// mass, mmol or mL. Returns NaN if it cannot be known yet.
function scaleFromLimiting(limitingRow) {
  if (!limitingRow) return NaN;
  if (limitingRow.dataset.source === 'equiv') {
    limitingRow.dataset.source = 'mmol'; // the limiting one is defined by its amount, not by its eq
  }
  const calculated = calculateComponent(readComponent(limitingRow), NaN);
  return parseFloat(calculated.mmol);
}

// Writes a calculated component into its row (except the value typed by hand)
function writeRow(row, calculated) {
  for (const [field, selector] of Object.entries(NUMBER_FIELDS)) {
    if (field !== calculated.source) row.querySelector(selector).value = calculated[field];
  }
}

// Recalculates the whole table and the totals. Called on every change.
function recalculateComponents() {
  const limitingRow = ensureLimiting();
  const scale = scaleFromLimiting(limitingRow);
  // The scale is not typed any more, but it is still saved with the reaction
  // (duplicating, the synthetic route and the reports use it)
  form.elements.scale.value = formatNumber(scale, 4);

  const finalConcentrationRows = []; // solvents with "M" = final concentration
  for (const row of componentsBody.rows) {
    const calculated = calculateComponent(readComponent(row), scale);
    if (row === limitingRow) calculated.equiv = '1';
    writeRow(row, calculated);
    if (calculated.role === 'solvent' && parseFloat(calculated.concentration) > 0) {
      finalConcentrationRows.push(row);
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

  // Solvents with a concentration (e.g. THF 0.5 M): that is the FINAL
  // concentration of the reaction. Total mL = scale / M; the solvent is
  // what is missing after the reagents added as solutions and the other
  // solvents typed in mL.   Example: 2 mmol at 0.5 M = 4 mL in total;
  // with 0.88 mL of n-BuLi in hexane → 3.12 mL of THF.
  const volumeOfRow = (row) => parseFloat(row.querySelector('.c-volume').value) || 0;
  let volumeAlreadyAdded = [...componentsBody.rows]
    .filter(row => !finalConcentrationRows.includes(row))
    .filter(row => row.dataset.role === 'solvent' || parseFloat(row.querySelector('.c-concentration').value) > 0)
    .reduce((sum, row) => sum + volumeOfRow(row), 0);
  for (const row of finalConcentrationRows) {
    const total = scale / parseFloat(row.querySelector('.c-concentration').value);
    const volume = Math.max(0, total - volumeAlreadyAdded);
    const solvent = { ...readComponent(row), volume: formatNumber(volume, 3), source: 'volume' };
    writeRow(row, { ...calculateComponent(solvent, scale), source: '' }); // also mass and mmol of solvent
    volumeAlreadyAdded += volume;
  }

  // Concentration = mmol of limiting reagent / total mL = mol/L (M).
  // Total mL = solvents + reagents added as solutions (their solvent counts too).
  const solventVolume = readComponents()
    .filter(c => c.role === 'solvent' || parseFloat(c.concentration) > 0)
    .reduce((sum, c) => sum + (parseFloat(c.volume) || 0), 0); // empty counts as 0
  const concentration = scale / solventVolume;
  document.getElementById('concentration').textContent =
    Number.isFinite(concentration) && concentration > 0 ? concentration.toFixed(3) + ' M' : '—';

  for (const row of componentsBody.rows) paintRowSummary(row); // folded cards (phone)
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

  // Already looked up, and the name has not changed since: nothing to do.
  // (It happens after a CAS number: the search while typing already wrote
  // the name, and leaving the field would otherwise search it again and
  // throw away the CAS number.)
  if (row.dataset.cid && row.dataset.lookedUp === name) return;
  row.dataset.lookedUp = name;

  // The name has changed: the previous PubChem data is no longer valid
  delete row.dataset.cid;
  delete row.dataset.cas;
  delete row.dataset.ghs;
  paintSafety(row);
  if (!name) {
    paintCompoundInfo(row);
    return;
  }

  // A CAS NUMBER was typed instead of a name (e.g. "64-17-5"): it is
  // searched the same way, and afterwards the real name is written in the
  // field, so the table does not keep showing just a number.
  const isCas = looksLikeCas(name); // (pubchem.js)
  paintCompoundInfo(row, t(isCas ? 'components.searchingCas' : 'components.searching'));
  // Written down so "Save" waits for it (the MW and SMILES are not lost
  // when the name is typed and "Save" is tapped straight away): see app.js
  const lookup = pubchemProperties(name);
  pendingLookups.add(lookup);
  try {
    const compound = await lookup;
    // If the name changed again while we were waiting, ignore this answer.
    // Also if the row is gone or the editor was left (another reaction is open).
    if (nameField.value.trim() !== name || !row.isConnected || activeView !== 'view-editor') return;

    if (!compound) {
      paintCompoundInfo(row, t('components.notFound'));
      return;
    }
    row.dataset.cid = compound.cid;
    row.dataset.formula = compound.formula;
    if (isCas) {
      row.dataset.cas = name;                      // kept with the compound
      if (compound.name) {
        nameField.value = compound.name;           // "64-17-5" → "Ethanol"
        row.dataset.lookedUp = compound.name;      // so it is not searched again
      }
    }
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
  } finally {
    pendingLookups.delete(lookup);
  }
}

// PubChem searches still running (see above)
const pendingLookups = new Set();

// When a SMILES is typed or pasted by hand: calculate formula and MW.
function updateFromSmiles(row) {
  const smiles = row.querySelector('.c-smiles').value.trim();
  delete row.dataset.cid; // it is no longer (necessarily) the PubChem compound
  delete row.dataset.cas;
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
// (recalculateComponents() is called afterwards by the general listener in app.js)
componentsBody.addEventListener('input', (event) => {
  const row = event.target.closest('tr');
  const source = SOURCE_BY_CLASS[event.target.classList[0]];
  if (!source) return;
  row.dataset.source = source;

  // Typing the mL of a solvent by hand: your volume wins over the final concentration
  if (source === 'volume' && row.dataset.role === 'solvent') {
    row.querySelector('.c-concentration').value = '';
  }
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

// Phone: tapping a folded card opens it; the small arrow ▴ folds it again
componentsBody.addEventListener('click', (event) => {
  const toggle = event.target.closest('.c-row-summary, .c-row-close');
  if (!toggle) return;
  const row = toggle.closest('tr');
  const open = toggle.classList.contains('c-row-summary');
  row.classList.toggle('row-open', open);
  // The keyboard focus goes to the other button, so it is not lost
  row.querySelector(open ? '.c-row-close' : '.c-row-summary').focus({ preventScroll: true });
});
// With the keyboard: Enter or Space, like a real button
componentsBody.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.c-row-summary, .c-row-close')) {
    event.preventDefault();
    event.target.click();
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
  // A COMPLETE CAS number was typed ("108-88-3"): the compound is looked up
  // without waiting for you to leave the field, because a CAS number is
  // finished the moment it is written (a name is not).
  const row = event.target.closest('tr');
  if (looksLikeCas(typedText)) {
    suggestionTimer = setTimeout(() => lookUpInPubchem(row), 600);
    return;
  }
  // A CAS number being typed is not a name: there is nothing to suggest yet
  if (typedText.length < 3 || /^[\d-]+$/.test(typedText)) return;

  // The compounds of YOUR inventory first (inventory.js): what the group
  // really has on the shelf is the most likely answer.
  const list = document.getElementById('pubchem-suggestions');
  list.innerHTML = '';
  for (const name of inventorySuggestions(typedText)) list.append(new Option('', name));

  // Wait 300 ms without typing before asking, so as not to overload PubChem.
  suggestionTimer = setTimeout(async () => {
    try {
      const names = await pubchemSuggestions(typedText);
      for (const name of names) {
        list.append(new Option('', name)); // <option value="name">
      }
    } catch (error) {
      // Offline: there are simply no suggestions.
    }
  }, 300);
});
