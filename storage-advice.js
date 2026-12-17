// =============================================================
//  ReacTrack · storage-advice.js   (v0.21)
//  WHERE TO KEEP A BOTTLE: a recommendation worked out from PubChem.
//
//  PubChem gives, for most compounds:
//   - the GHS hazard codes (H225 = highly flammable liquid, H260 = gives
//     flammable gas with water…)
//   - the GHS precautionary codes (P402 = store in a dry place, P403 =
//     well-ventilated place, P235 = keep cool, P410 = protect from
//     sunlight…)
//   - a free text "Storage Conditions", copied from safety data sheets
//     ("Keep refrigerated", "Store under argon", "Hygroscopic"…)
//
//  The app reads the three and turns them into a few short labels
//  ("Fridge 2–8 °C", "Dry place", "Flammables cabinet"…). Each label
//  remembers WHY it was given (the codes or the words found), and the
//  card shows it when the finger/mouse rests on it.
//
//  It is ADVICE, not a rule: the label of the bottle and its safety data
//  sheet always win.
//
//  TO CHANGE A RULE OR ADD ONE: edit STORAGE_RULES below and write the
//  name of the new label in i18n.js (storage.<id>, in en and es).
// =============================================================

// Each rule: an id (its name is in i18n.js: storage.<id>), the codes that
// give it, and the words of the free text that give it (a regular
// expression, case does not matter). They are listed from the most
// important to the least: that is the order of the labels on the card.
const STORAGE_RULES = [
  // Temperature
  { id: 'freezer',    codes: [],
    words: /(?<!not |no )freezer|[-−]\s*(?:18|20|25|70|80)\s*°\s*c\b/i },
  { id: 'fridge',     codes: [],
    words: /refrigerat|fridge|2\s*[-–]\s*8\s*°?\s*c\b|\b(?:below|at)\s+(?:\+)?[2-8]\s*°\s*c\b/i },
  { id: 'cool',       codes: ['P235', 'P411', 'P412', 'P413'],
    words: /\bcool\b/i },
  // Air and water
  { id: 'inert',      codes: ['P231', 'P222', 'P422', 'H250'],
    words: /inert gas|under (?:dry )?(?:argon|nitrogen)|under liquid|exclude air|air[- ]sensitive/i },
  { id: 'moisture',   codes: ['H260', 'H261', 'EUH014', 'EUH029', 'P223', 'P232'],
    words: /moisture[- ]sensitive|sensitive to moisture|protect(?:ed)? from moisture|reacts? (?:violently )?with water|water[- ]reactive/i },
  { id: 'dry',        codes: ['P402'],
    words: /\bdry\b|hygroscopic|deliquescent/i },
  { id: 'light',      codes: ['P410'],
    words: /protect(?:ed)? from (?:sun)?light|light[- ]sensitive|sensitive to light|in the dark|\bamber\b/i },
  { id: 'ventilated', codes: ['P403'],
    words: /well[- ]ventilated|ventilated/i },
  // Which cupboard
  { id: 'flammable',  codes: ['H220', 'H221', 'H222', 'H223', 'H224', 'H225', 'H226', 'H228', 'H250', 'H251', 'H252'],
    words: null }, // only the codes: "away from flammable materials" is said of oxidisers
  { id: 'oxidiser',   codes: ['H270', 'H271', 'H272'],
    words: null }, // only the codes: "keep away from oxidizers" is said of almost everything
  { id: 'corrosive',  codes: ['H290', 'H314'],
    words: null },
  { id: 'toxic',      codes: ['P405', 'H300', 'H310', 'H330'],
    words: /store locked up|locked up/i },
  { id: 'peroxide',   codes: ['EUH019'],
    words: /may form (?:explosive )?peroxides|peroxide[- ]former/i },
];

// Labels that make another one unnecessary: if "freezer" is given,
// "fridge" and "cool" are not shown as well; if it must be kept under an
// inert gas, "dry place" is already included.
const STORAGE_SUPERSEDES = {
  freezer: ['fridge', 'cool'],
  fridge: ['cool'],
  inert: ['dry'],
  moisture: ['dry'],
};

// When nothing special is found
const STORAGE_DEFAULT = 'shelf';
// When PubChem has NO data at all (no GHS codes and no storage text):
// that is not the same as "nothing special" — e.g. sodium hydride has no
// GHS classification in PubChem, and it must not be called harmless.
const STORAGE_UNKNOWN = 'unknown';

// Pure calculation (no internet, so it can be tested alone):
//   { codes: ['H225', 'P403', 'P235'], text: 'Keep tightly closed…' }
//   → { tags: ['cool', 'ventilated', 'flammable'],
//       why: { cool: 'P235', ventilated: 'P403', flammable: 'H225' } }
function storageAdvice({ codes = [], text = '' } = {}) {
  if (!codes.length && !text.trim()) return { tags: [STORAGE_UNKNOWN], why: {} };
  const have = new Set(codes.map(code => code.toUpperCase()));
  const tags = [];
  const why = {};
  for (const rule of STORAGE_RULES) {
    const reasons = rule.codes.filter(code => have.has(code));
    const word = rule.words ? text.match(rule.words)?.[0] : null;
    if (word) reasons.push(`“${word.trim()}”`);
    if (!reasons.length) continue;
    tags.push(rule.id);
    why[rule.id] = reasons.join(' · ');
  }
  // Remove the labels another one already covers
  const hidden = new Set(tags.flatMap(tag => STORAGE_SUPERSEDES[tag] ?? []));
  const shown = tags.filter(tag => !hidden.has(tag));
  for (const tag of Object.keys(why)) if (!shown.includes(tag)) delete why[tag];

  if (!shown.length) return { tags: [STORAGE_DEFAULT], why: {} };
  return { tags: shown, why };
}

// Asks PubChem for what is needed (two requests: the GHS classification
// and the storage conditions) and returns the codes and the text:
//   { codes: ['H225', 'P210', …], text: '…' }
// It throws an error without a connection (caught where it is used).
async function pubchemStorageData(cid) {
  const get = async (heading) => {
    const url = `${PUBCHEM_URL}/pug_view/data/compound/${cid}/JSON?heading=${encodeURIComponent(heading)}`;
    const response = await fetch(url);
    if (response.status === 404) return null; // PubChem has nothing under that heading
    if (!response.ok) throw new Error('PubChem is not responding');
    return response.json();
  };
  const [ghs, storage] = await Promise.all([get('GHS Classification'), get('Storage Conditions')]);

  // The blocks of information of the answer, in order, wherever they are
  // in the tree of sections
  const blocks = (data) => {
    const found = [];
    const walk = (section) => {
      found.push(...(section.Information ?? []));
      (section.Section ?? []).forEach(walk);
    };
    if (data?.Record) walk(data.Record);
    return found;
  };
  const strings = (block) => (block?.Value?.StringWithMarkup ?? []).map(piece => piece.String ?? '');

  // The codes: "H225: Highly flammable…" and "P210, P233, P403+P235, and P501"
  // → H225, P210, P233, P403, P235, P501. PubChem repeats the classification
  // from many sources, some of them odd: as in safety.js, only the FIRST
  // one is used, the summary of ECHA (European Chemicals Agency).
  const ghsBlocks = blocks(ghs);
  const first = (name) => strings(ghsBlocks.find(block => block.Name === name));
  const codeText = [...first('GHS Hazard Statements'), ...first('Precautionary Statement Codes')].join(' ');
  const codes = [...new Set(codeText.match(/\b(?:EUH|H|P)\d{3}\b/g) ?? [])];

  // The storage text: all of it (they are short sentences of data sheets)
  const text = blocks(storage).flatMap(strings).join(' \n ');
  return { codes, text };
}

// All together: from a PubChem CID to the recommendation that is saved in
// the inventory entry ("storage"):
//   { tags: [...], why: {...}, cid: 702, checked: '2026-12-17T…' }
async function storageAdviceForCid(cid) {
  const data = await pubchemStorageData(cid);
  return { ...storageAdvice(data), cid, checked: new Date().toISOString() };
}

// The labels of a recommendation as small coloured chips (the colour
// depends on the kind: styles.css, .storage-chip[data-kind]).
// compact = true → only the first ones and a "+2", for the narrow rows.
function storageChips(storage, compact = false) {
  const line = create('span', 'storage-line'); // (app.js)
  const tags = storage?.tags ?? [];
  const shown = compact ? tags.slice(0, 2) : tags;
  for (const tag of shown) {
    const chip = create('span', 'storage-chip', t('storage.' + tag));
    chip.dataset.kind = tag;
    const why = storage.why?.[tag];
    if (why) chip.title = t('storage.because', { why });
    line.append(chip);
  }
  if (shown.length < tags.length) line.append(create('span', 'storage-chip', '+' + (tags.length - shown.length)));
  return line;
}
