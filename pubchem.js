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

// -------------------------------------------------------------
// CAS NUMBERS (e.g. 64-17-5 = ethanol)
// Every chemical bottle has one on its label, and it is much safer to
// type than a name: there is only one compound per CAS number.
// PubChem understands them in the same search as the names.
// -------------------------------------------------------------

// Does this text look like a CAS number? 2-7 digits, 2 digits, 1 digit.
// The last digit is a CHECK digit: it is calculated from the others, so a
// typo ("64-17-6") is caught here instead of giving the wrong compound.
//   Rule: multiply the digits from right to left by 1, 2, 3… add them up;
//   the remainder of dividing by 10 must be the last digit.
function looksLikeCas(text) {
  const clean = (text ?? '').trim();
  if (!/^\d{2,7}-\d{2}-\d$/.test(clean)) return false;
  const digits = clean.replace(/-/g, '').split('').map(Number);
  const check = digits.pop();
  let sum = 0;
  digits.reverse().forEach((digit, position) => { sum += digit * (position + 1); });
  return sum % 10 === check;
}

// Looks up a compound by name and returns its properties:
//   { cid: 240, formula: "C7H6O", mw: 106.12, smiles: "C1=CC=C(C=C1)C=O" }
// Returns null if PubChem does not know it.
// Without a connection it throws an error (caught with try/catch where it is used).
async function pubchemProperties(name) {
  // "Title" is the usual name of the compound ("Benzaldehyde"): it is what
  // we write in the field when the search was made with a CAS number.
  const properties = 'Title,MolecularFormula,MolecularWeight,SMILES';
  const searchedName = encodeURIComponent(nameForPubchem(name));
  const url = `${PUBCHEM_URL}/pug/compound/name/${searchedName}/property/${properties}/JSON`;
  const response = await fetch(url);
  // A CAS number that this search does not know: it is looked for in the
  // list of registry numbers of PubChem ("xref/RN"), which is where the CAS
  // numbers really live. So a bottle is found even if its number is not
  // among the names of the compound.
  if (response.status === 404) {
    return looksLikeCas(name) ? pubchemByCas(name) : null;
  }
  if (!response.ok) throw new Error('PubChem is not responding');

  const data = await response.json();
  const p = data.PropertyTable.Properties[0]; // the first result is the most relevant
  return propertiesFrom(p);
}

// The answer of PubChem (one compound) → the object the app uses
function propertiesFrom(p) {
  return {
    cid: p.CID,                          // identification number in PubChem
    name: p.Title ?? '',                 // its usual name
    formula: p.MolecularFormula,
    mw: parseFloat(p.MolecularWeight),   // PubChem sends it as text: "106.12"
    smiles: p.SMILES,
  };
}

// Second way of finding a compound by its CAS number: the registry
// numbers ("RN") give the CID, and the CID gives the properties.
async function pubchemByCas(cas) {
  const found = await fetch(`${PUBCHEM_URL}/pug/compound/xref/RN/${encodeURIComponent(cas)}/cids/JSON`);
  if (!found.ok) return null;
  const cid = (await found.json()).IdentifierList?.CID?.[0];
  if (!cid) return null;

  const properties = 'Title,MolecularFormula,MolecularWeight,SMILES';
  const response = await fetch(`${PUBCHEM_URL}/pug/compound/cid/${cid}/property/${properties}/JSON`);
  if (!response.ok) return null;
  const p = (await response.json()).PropertyTable?.Properties?.[0];
  return p ? propertiesFrom(p) : null;
}

// The same, but starting from a STRUCTURE (SMILES) instead of a name.
// Used to find out whether a predicted product is a known compound
// (reactions.js) and to fill in an inventory entry drawn by hand.
// Returns null if PubChem does not have that exact structure.
async function pubchemFromSmiles(smiles) {
  const properties = 'Title,MolecularFormula,MolecularWeight,SMILES';
  const url = `${PUBCHEM_URL}/pug/compound/smiles/${encodeURIComponent(smiles)}/property/${properties}/JSON`;
  const response = await fetch(url);
  if (response.status === 404 || response.status === 400) return null;
  if (!response.ok) throw new Error('PubChem is not responding');
  const data = await response.json();
  const p = data.PropertyTable?.Properties?.[0];
  return p ? propertiesFrom(p) : null;
}

// The CAS number of a compound, from its PubChem CID ('' if it has none).
// PubChem keeps it among the "synonyms" of the compound, so we look for the
// first synonym with the shape of a CAS number.
async function pubchemCas(cid) {
  const response = await fetch(`${PUBCHEM_URL}/pug/compound/cid/${cid}/synonyms/JSON`);
  if (!response.ok) return '';
  const data = await response.json();
  const synonyms = data.InformationList?.Information?.[0]?.Synonym ?? [];
  return synonyms.find(looksLikeCas) ?? '';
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
