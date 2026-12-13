// =============================================================
//  ReacTrack · search.js
//  Quick search of reactions in ALL notebooks.
//
//  Searches in: code, title, notebook, components (name, SMILES and
//  formula), conditions, procedure, purification, notes and characterization
//  (data, spectrum file names, techniques and their notes).
//  Ignoring capitals and accents: "benzaldehido" finds "benzaldehído".
//  With several words, the reaction must contain all of them: "Pd THF".
// =============================================================

const searchField = document.getElementById('search-text');
const filterNotebook = document.getElementById('filter-notebook');
const filterStatus = document.getElementById('filter-status');
const searchResults = document.getElementById('search-results');
const searchSummary = document.getElementById('search-summary');

// Maximum number of cards at once (drawing many structures takes time)
const MAX_RESULTS = 50;

// "Normalized" text: lower case and without accents ("Ácido" → "acido").
function normalize(text) {
  return String(text ?? '')
    .normalize('NFD')                  // splits each letter from its accent: "á" → "a" + "´"
    .replace(/[̀-ͯ]/g, '')   // and removes the accents
    .toLowerCase();
}

// All the searchable text of an experiment, together.
// Statuses and purification are searched by their name in the current language.
function searchableText(exp) {
  return normalize([
    exp.code, exp.title, t('status.' + exp.status), exp.date,
    findNotebook(exp.notebookId)?.name,
    ...(exp.components ?? []).flatMap(c => [c.name, c.smiles, c.formula, shortName(c)]),
    exp.temperature, exp.atmosphere, exp.procedure,
    exp.purification ? t('purification.' + exp.purification) : '',
    exp.purificationDetails, exp.notes, exp.characterizationData,
    // Spectra: file name, technique ("1H NMR") and note ("CDCl3, 400 MHz")
    ...(exp.attachments ?? [])
      .filter(a => a.category === 'characterization')
      .flatMap(a => [a.name, t('technique.' + a.technique), a.note]),
  ].join(' '));
}

function paintSearch() {
  fillNotebookSelect(filterNotebook, t('search.allNotebooks'));

  const words = normalize(searchField.value).split(/\s+/).filter(Boolean);
  const found = experiments
    .filter(exp => !filterNotebook.value || exp.notebookId === filterNotebook.value)
    .filter(exp => !filterStatus.value || exp.status === filterStatus.value)
    .filter(exp => {
      const text = searchableText(exp);
      return words.every(word => text.includes(word));
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')); // most recent first

  // Summary: "3 reactions" (and a warning if there are more than shown)
  let summary = t('search.count', { count: found.length });
  if (found.length > MAX_RESULTS) {
    summary += t('search.tooMany', { max: MAX_RESULTS });
  }
  searchSummary.textContent = summary;

  searchResults.innerHTML = '';
  for (const exp of found.slice(0, MAX_RESULTS)) {
    // true → the card also shows the notebook name
    searchResults.append(createExperimentCard(exp, true));
  }
}

// Search while typing, after 250 ms without a key press.
let searchTimer;
searchField.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(paintSearch, 250);
});
filterNotebook.addEventListener('change', paintSearch);
filterStatus.addEventListener('change', paintSearch);
