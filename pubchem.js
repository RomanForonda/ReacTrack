// =============================================================
//  ReacTrack · pubchem.js
//  Connection to PubChem, the public database of chemical
//  compounds of the NIH (USA). Free and without registration.
//  Documentation: https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest
//
//  - It needs internet. Without a connection the app still works,
//    just without suggestions or automatic data.
//  - PubChem names are in ENGLISH ("benzaldehyde").
//  - PubChem asks for no more than 5 requests per second.
// =============================================================

const PUBCHEM_URL = 'https://pubchem.ncbi.nlm.nih.gov/rest';

// Names PubChem does not understand → a name it does understand.
// Useful for abbreviations and for Spanish names of common compounds.
// Written in lower case and without accents. Add the ones you use.
const PUBCHEM_ALIASES = {
  'dcm': 'dichloromethane',
  'diclorometano': 'dichloromethane',
  'agua': 'water',
  'metanol': 'methanol',
  'etanol': 'ethanol',
  'acetona': 'acetone',
  'tolueno': 'toluene',
  'hexano': 'hexane',
  'cloroformo': 'chloroform',
  'acetato de etilo': 'ethyl acetate',
  'acoet': 'ethyl acetate',
  'eter dietilico': 'diethyl ether',
  'eter': 'diethyl ether',
  'acetonitrilo': 'acetonitrile',
  'piridina': 'pyridine',
  'acido acetico': 'acetic acid',
  'dioxano': '1,4-dioxane',
  '1,4-dioxano': '1,4-dioxane',
  'benceno': 'benzene',
  'trietilamina': 'triethylamine',
  'tetrahidrofurano': 'tetrahydrofuran',
};

// Translates a name using PUBCHEM_ALIASES (if it is not there, it is kept as is).
function nameForPubchem(name) {
  const key = name.trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, ''); // without accents
  return PUBCHEM_ALIASES[key] ?? name;
}

// Returns up to 10 compound names that start with "text".
// Example: "benzald" → ["benzaldehyde", "3-(Trifluoromethyl)benzaldehyde", ...]
async function pubchemSuggestions(text) {
  const url = `${PUBCHEM_URL}/autocomplete/compound/${encodeURIComponent(text)}/json?limit=10`;
  const response = await fetch(url);
  if (!response.ok) return [];
  const data = await response.json();
  return data.dictionary_terms?.compound ?? [];
}

// Looks up a compound by name and returns its properties:
//   { cid: 240, formula: "C7H6O", mw: 106.12, smiles: "C1=CC=C(C=C1)C=O" }
// Returns null if PubChem does not know it.
// Without a connection it throws an error (caught with try/catch where it is used).
async function pubchemProperties(name) {
  const properties = 'MolecularFormula,MolecularWeight,SMILES';
  const searchedName = encodeURIComponent(nameForPubchem(name));
  const url = `${PUBCHEM_URL}/pug/compound/name/${searchedName}/property/${properties}/JSON`;
  const response = await fetch(url);
  if (response.status === 404) return null; // not found
  if (!response.ok) throw new Error('PubChem is not responding');

  const data = await response.json();
  const p = data.PropertyTable.Properties[0]; // the first result is the most relevant
  return {
    cid: p.CID,                          // identification number in PubChem
    formula: p.MolecularFormula,
    mw: parseFloat(p.MolecularWeight),   // PubChem sends it as text: "106.12"
    smiles: p.SMILES,
  };
}

// Safety data (GHS) of a compound, from its CID:
//   { pictograms: ['GHS02', 'GHS07'], signal: 'Danger', statements: ['H225: Highly flammable…', …] }
// If PubChem has no classification, it returns empty lists.
async function pubchemSafety(cid) {
  const url = `${PUBCHEM_URL}/pug_view/data/compound/${cid}/JSON?heading=GHS+Classification`;
  const response = await fetch(url);
  if (response.status === 404) return { pictograms: [], signal: '', statements: [] };
  if (!response.ok) throw new Error('PubChem is not responding');
  const data = await response.json();

  // The answer is a tree of sections. We walk through all of them and
  // collect, in order, their blocks of information ("Information").
  const blocks = [];
  const walk = (section) => {
    blocks.push(...(section.Information ?? []));
    (section.Section ?? []).forEach(walk);
  };
  walk(data.Record);

  // PubChem repeats the classification from several sources: we use the first,
  // which is the official summary of ECHA (European Chemicals Agency).
  const firstBlock = (name) =>
    blocks.find(b => b.Name === name)?.Value?.StringWithMarkup ?? [];

  const pictograms = firstBlock('Pictogram(s)')
    .flatMap(s => s.Markup ?? [])
    .map(m => m.URL.match(/GHS\d\d/)?.[0]) // ".../images/ghs/GHS07.svg" → "GHS07"
    .filter(Boolean);

  return {
    pictograms: [...new Set(pictograms)], // a Set removes duplicates
    signal: firstBlock('Signal')[0]?.String ?? '',
    statements: firstBlock('GHS Hazard Statements').map(s => s.String),
  };
}

// Address of the compound's page on the PubChem website.
function pubchemLink(cid) {
  return `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`;
}
