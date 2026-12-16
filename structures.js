// =============================================================
//  ReacTrack · structures.js
//  Draws molecules from their SMILES and calculates formula and MW.
//
//  Uses the SmilesDrawer library (lib/smiles-drawer.min.js, MIT licence):
//  https://github.com/reymond-group/smilesDrawer
//  Works offline: the drawing is made by the browser itself.
// =============================================================

// Drawing size: pixels per library unit
// (a bond is 30 units long → 30 × 0.8 = 24 px).
// Using the same scale for all of them makes bonds the same
// length in the whole scheme, as in a publication.
const DRAWING_SCALE = 0.8;  // scheme inside the experiment
const MINI_SCALE = 0.55;    // small scheme on the cards (shrinks if it does not fit)

// Atomic masses (g/mol) of the elements most used in synthesis.
// If you need another element, add it here.
const ATOMIC_MASSES = {
  H: 1.008, Li: 6.94, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998,
  Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06,
  Cl: 35.45, K: 39.098, Ca: 40.078, Ti: 47.867, Cr: 51.996, Mn: 54.938,
  Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Se: 78.971,
  Br: 79.904, Ru: 101.07, Rh: 102.91, Pd: 106.42, Ag: 107.87, Sn: 118.71,
  I: 126.90, Cs: 132.91, Ba: 137.33, Os: 190.23, Ir: 192.22, Pt: 195.08,
  Au: 196.97, Hg: 200.59, Pb: 207.2, Bi: 208.98,
};

// How each atmosphere is written in the scheme ("air" is not written)
const ATMOSPHERE_LABELS = { N2: 'N₂', Ar: 'Ar' };

// Draws a molecule. Returns { svg, formula } or null if the SMILES is not valid.
// Example: drawMolecule('C1=CC=C(C=C1)C=O') → { svg: <svg…>, formula: 'C7H6O' }
function drawMolecule(smiles) {
  let result = null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const drawer = new SmilesDrawer.SvgDrawer({});

  // parse() reads the SMILES and calls the first function if it is correct
  // or the second one if it has errors (e.g. an unclosed parenthesis).
  SmilesDrawer.parse(
    smiles,
    (tree) => {
      drawer.draw(tree, svg, 'light');
      result = { svg, formula: drawer.getMolecularFormula() };
    },
    () => {}, // invalid SMILES: result stays null
  );
  if (!result) return null;

  // The library sets the "viewBox" (the drawn area) to the size of the
  // molecule. We give the SVG a width proportional to that area.
  const areaWidth = parseFloat(svg.getAttribute('viewBox').split(' ')[2]);
  const width = Math.round(areaWidth * DRAWING_SCALE);
  svg.setAttribute('width', width);
  svg.setAttribute('height', width);
  return result;
}

// The library always draws inside a square, which leaves white gaps around
// long molecules. This crops the drawing to what it really takes up.
// It only works if the drawing is already visible on the page.
function trimMolecule(svg, scale = DRAWING_SCALE) {
  const box = svg.getBBox(); // rectangle taken by the lines and letters
  if (box.width === 0) return; // not visible (e.g. in another tab): left as is

  const margin = 6;
  const width = box.width + 2 * margin;
  const height = box.height + 2 * margin;
  svg.setAttribute('viewBox', `${box.x - margin} ${box.y - margin} ${width} ${height}`);
  svg.setAttribute('width', Math.round(width * scale));
  svg.setAttribute('height', Math.round(height * scale));
}

// -------------------------------------------------------------
// REACTION SCHEME
//   reactants  →  products
//   above the arrow: catalysts (and reactants without a structure)
//   below the arrow: solvents and conditions
// Used in the editor (big) and on the list cards (small).
// -------------------------------------------------------------

// Builds the scheme inside "container" from an experiment's data:
// { components, temperature, time, timeUnit, atmosphere }.
// Returns false if there is nothing to draw.
// Important: the container must be visible so the drawings can be trimmed.
function buildScheme(container, data, scale = DRAWING_SCALE) {
  container.innerHTML = '';
  const components = data.components ?? [];
  const withRole = (role) => components.filter(c => c.role === role && (c.name || c.smiles));
  const reactants = withRole('reactant');
  const products = withRole('product');

  const left = reactants.filter(r => r.smiles);
  // Above the arrow: catalysts, bases and the reactants without a structure
  const aboveArrow = [...withRole('catalyst'), ...withRole('base'), ...reactants.filter(r => !r.smiles)];

  const somethingToDraw = left.length > 0 || products.some(p => p.smiles);
  if (!somethingToDraw) return false;

  // Left side: reactants separated by "+"
  addMolecules(container, left);

  // Arrow with text above and below
  const belowArrow = [
    ...withRole('solvent').map(shortName),
    data.temperature,
    data.time ? `${data.time} ${t('unit.' + (data.timeUnit || 'h'))}` : '',
    ATMOSPHERE_LABELS[data.atmosphere] ?? '',
  ].filter(Boolean); // removes empty texts

  const arrow = create('div', 'arrow');
  arrow.append(
    create('span', 'arrow-text', aboveArrow.map(shortName).join(', ')),
    create('span', 'arrow-line'),
    create('span', 'arrow-text', belowArrow.join(', ')),
  );
  container.append(arrow);

  // Right side: products separated by "+"
  addMolecules(container, products);

  // Now that they are on the page, fit each drawing to its real size
  for (const svg of container.querySelectorAll('svg')) {
    trimMolecule(svg, scale);
  }
  return true;
}

// If the scheme is wider than its box (e.g. on the phone), shrinks
// the drawings just enough for it to fit (down to half size at most).
function fitScheme(container) {
  const overflow = container.scrollWidth - container.clientWidth; // pixels that do not fit
  if (overflow <= 0) return;

  const drawings = [...container.querySelectorAll('svg')];
  const drawingsWidth = drawings.reduce((sum, svg) => sum + Number(svg.getAttribute('width')), 0);
  const factor = Math.max(0.5, (drawingsWidth - overflow) / drawingsWidth);
  for (const svg of drawings) {
    svg.setAttribute('width', Math.floor(svg.getAttribute('width') * factor));
    svg.setAttribute('height', Math.floor(svg.getAttribute('height') * factor));
  }
}

// Small scheme of a card, drawn only when the card is about to appear on the
// screen (IntersectionObserver). A notebook with 300 reactions no longer
// draws 900 molecules at once (seconds with the phone frozen): only those
// that are seen, and the rest while scrolling.
const pendingMiniSchemes = new WeakMap(); // box → reaction to draw
const miniSchemeObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      miniSchemeObserver.unobserve(entry.target);
      drawMiniScheme(entry.target, pendingMiniSchemes.get(entry.target));
    }
  }, { rootMargin: '400px 0px' }) // a bit before it enters the screen
  : null;

function drawMiniSchemeLater(container, exp) {
  if (!miniSchemeObserver) { // very old browser: as before
    requestAnimationFrame(() => drawMiniScheme(container, exp));
    return;
  }
  pendingMiniSchemes.set(container, exp);
  miniSchemeObserver.observe(container);
}

function drawMiniScheme(container, exp) {
  if (!container.isConnected || !exp) return; // the list was redrawn meanwhile
  const drawn = buildScheme(container, exp, MINI_SCALE);
  container.hidden = !drawn;
  if (drawn) fitScheme(container);
}

// Adds several molecules to the container, with a "+" between them.
function addMolecules(container, compounds) {
  compounds.forEach((compound, i) => {
    if (i > 0) container.append(create('span', 'plus', '+'));
    container.append(createSchemeMolecule(compound));
  });
}

// One molecule of the scheme: its drawing and its name below.
// Without a SMILES (or with an invalid one), only the name is shown.
function createSchemeMolecule(compound) {
  const figure = create('figure', 'molecule');
  const molecule = compound.smiles ? drawMolecule(compound.smiles) : null;
  if (molecule) {
    figure.append(molecule.svg);
  }
  figure.append(create('figcaption', '', compound.name || (molecule ? '' : '?')));
  return figure;
}

// Short name of a compound for the arrow:
//  - a known liquid (by its PubChem CID): its abbreviation, "THF"
//  - a solvent whose name ends in parentheses: what is inside,
//    "Tetrahydrofuran (THF)" → "THF"  (not for reactants: "NaOH (aq)" stays as is)
//  - otherwise, the name as it is
function shortName(component) {
  const known = KNOWN_LIQUIDS[component.cid];
  if (known) return localized(known.short);
  const name = component.name || '';
  const inParentheses = name.match(/\(([^)]+)\)\s*$/); // what is between ( ) at the end
  return component.role === 'solvent' && inParentheses ? inParentheses[1] : name;
}

// Calculates the molecular weight from the formula.
// Example: 'C7H6O' → 106.12. Returns NaN if there is an unknown element.
function molecularWeight(formula) {
  let total = 0;
  // Each piece is a symbol (capital + optional lower-case letter) and an optional number: C7, H6, O, Cl3…
  for (const [, element, count] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    total += (ATOMIC_MASSES[element] ?? NaN) * (count ? Number(count) : 1);
  }
  return Math.round(total * 100) / 100; // 2 decimals
}
