// =============================================================
//  ReacTrack · substructure.js
//  SEARCH BY SUBSTRUCTURE: reactions with a compound that contains a
//  given fragment (e.g. a pyridine ring: "c1ccncc1").
//
//  Uses RDKit.js (lib/rdkit/, BSD licence), the WebAssembly version of
//  RDKit, the reference open-source cheminformatics toolkit:
//  https://www.rdkit.org/docs/JSMolInterface.html
//  It is big (~7 MB), so it is loaded only the first time it is needed.
//  Note: WebAssembly cannot be loaded when index.html is opened as a file
//  (double click); it works in the online version (GitHub Pages).
//
//  The query can be a SMILES (drawn or typed) or a SMARTS.
// =============================================================

const substructureQuery = document.getElementById('substructure-query');
const substructureRole = document.getElementById('substructure-role');
const substructureStatus = document.getElementById('substructure-status');

let rdkitLoading = null;     // promise of the loading (so it is loaded only once)
const moleculeCache = new Map(); // SMILES → RDKit molecule (or null if invalid)

// Loads RDKit: first its JavaScript, then its WebAssembly engine.
function loadRDKit() {
  if (!rdkitLoading) {
    rdkitLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'lib/rdkit/RDKit_minimal.js';
      script.onload = () =>
        initRDKitModule({ locateFile: () => 'lib/rdkit/RDKit_minimal.wasm' }).then(resolve, reject);
      script.onerror = reject;
      document.head.append(script);
    }).catch(error => {
      rdkitLoading = null; // it can be tried again later
      throw error;
    });
  }
  return rdkitLoading;
}

// RDKit molecule from a SMILES, or null if it is not valid. Kept in memory
// so each compound is read only once.
function moleculeFor(RDKit, smiles) {
  if (!moleculeCache.has(smiles)) {
    let molecule = null;
    try {
      molecule = RDKit.get_mol(smiles);
      if (molecule && !molecule.is_valid()) {
        molecule.delete();
        molecule = null;
      }
    } catch (error) {
      molecule = null;
    }
    moleculeCache.set(smiles, molecule);
  }
  return moleculeCache.get(smiles);
}

// The query as an RDKit "query molecule".
// A SMILES is read as a molecule first, so that aromatic rings are recognized
// however they are written ("C1=CC=CC=C1" = "c1ccccc1") and then turned into
// a SMARTS. If it is not a valid SMILES, it is read as SMARTS directly.
function queryFor(RDKit, text) {
  let smarts = text;
  const asMolecule = moleculeFor(RDKit, text);
  if (asMolecule) smarts = asMolecule.get_smarts();
  let query = null;
  try {
    query = RDKit.get_qmol(smarts);
  } catch (error) {
    query = null;
  }
  if (!query || !query.is_valid()) {
    query?.delete();
    return null;
  }
  return query;
}

// Keeps only the experiments with a compound that contains the query.
// Without a query, the list is returned as it is.
async function applySubstructureFilter(list) {
  const text = substructureQuery.value.trim();
  substructureStatus.textContent = '';
  if (!text) return list;

  substructureStatus.textContent = t('substructure.loading');
  let RDKit;
  try {
    RDKit = await loadRDKit();
  } catch (error) {
    substructureStatus.textContent = t('substructure.loadError');
    return [];
  }
  const query = queryFor(RDKit, text);
  if (!query) {
    substructureStatus.textContent = t('substructure.invalid');
    return [];
  }

  const role = substructureRole.value; // '' = any compound
  const found = list.filter(exp => (exp.components ?? []).some(c => {
    if (!c.smiles || (role && c.role !== role)) return false;
    const molecule = moleculeFor(RDKit, c.smiles);
    // get_substruct_match returns "{}" when there is no match
    return molecule && molecule.get_substruct_match(query) !== '{}';
  }));
  query.delete(); // RDKit objects must be freed by hand
  substructureStatus.textContent = '';
  return found;
}

// Search while typing (waiting a moment) and when the role changes
let substructureTimer;
substructureQuery.addEventListener('input', () => {
  clearTimeout(substructureTimer);
  substructureTimer = setTimeout(paintSearch, 500);
});
substructureRole.addEventListener('change', paintSearch);

// "✎ Draw" → draw the fragment with the structure editor
document.getElementById('btn-draw-substructure').addEventListener('click', async () => {
  const smiles = await openStructureEditor(substructureQuery.value.trim());
  if (smiles === null) return;
  substructureQuery.value = smiles;
  paintSearch();
});
