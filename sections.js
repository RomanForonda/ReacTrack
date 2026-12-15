// =============================================================
//  ReacTrack · sections.js
//  FOLDABLE SECTIONS of the reaction editor (General data, Reaction
//  scheme, Reagents and solvents, Conditions, Procedure…).
//
//  - Tapping the title of a section folds it (the arrow ▾ on the right
//    turns). Folded, it shows only its title and a short SUMMARY of what
//    is filled in, e.g. "−78 °C · 3 h · Ar". Tapping again unfolds it.
//  - The app remembers which sections you keep folded (in this browser),
//    and folds them again the next time you open a reaction.
//  - A NEW reaction always starts with everything unfolded: you are writing.
//  - The scheme and the reaction hazards are still shown when folded.
//  - If a required field is missing when saving, its section unfolds.
//
//  In index.html each section is <fieldset data-section="name"> and its
//  title is a <button class="section-toggle"> inside the <legend>.
// =============================================================

const SECTIONS_KEY = 'reactrack-folded-sections'; // e.g. { components: true, notes: true }
const sectionBoxes = [...document.querySelectorAll('#experiment-form fieldset[data-section]')];
const foldAllButton = document.getElementById('btn-fold-all');

// Arrow icon (a "v" that turns to ">" when the section is folded: styles.css)
const CHEVRON_SVG = '<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

// Preparation, once: the arrow in each title and an (empty) box for the summary
for (const box of sectionBoxes) {
  const button = box.querySelector('.section-toggle');
  button.insertAdjacentHTML('beforeend', CHEVRON_SVG); // our own HTML: safe
  button.setAttribute('aria-expanded', 'true');
  // The scheme does not need a summary: the drawing itself stays visible
  // (document.createElement and not create(): app.js, where create() is, loads later)
  if (box.dataset.section !== 'scheme') {
    const summary = document.createElement('div');
    summary.className = 'section-summary';
    box.querySelector('legend').after(summary);
  }
}


// -------------------------------------------------------------
// FOLD AND UNFOLD
// -------------------------------------------------------------

function isFolded(box) {
  return box.classList.contains('folded');
}

function setFolded(box, folded) {
  box.classList.toggle('folded', folded);
  box.querySelector('.section-toggle').setAttribute('aria-expanded', String(!folded));
  if (folded) paintSectionSummary(box);
}

// Remembers which sections are folded (for the next reactions)
function rememberFolded() {
  const folded = {};
  for (const box of sectionBoxes) {
    if (isFolded(box)) folded[box.dataset.section] = true;
  }
  localStorage.setItem(SECTIONS_KEY, JSON.stringify(folded));
}

// Called by app.js when a reaction is opened in the editor.
// isNew = it was never saved (new reaction or a copy): everything unfolded.
function prepareSections(isNew) {
  const folded = isNew ? {} : readSaved(SECTIONS_KEY, {}); // (storage.js)
  for (const box of sectionBoxes) {
    setFolded(box, Boolean(folded[box.dataset.section]));
  }
  paintFoldAllButton();
}

// Tapping a title folds / unfolds its section
for (const box of sectionBoxes) {
  box.querySelector('.section-toggle').addEventListener('click', () => {
    setFolded(box, !isFolded(box));
    rememberFolded();
    paintFoldAllButton();
    // The scheme is fitted to the space it has: redraw it at its new size
    if (box.dataset.section === 'scheme') drawScheme();
  });
}

// "Fold all" / "Unfold all" (at the top of the Experiment tab)
function paintFoldAllButton() {
  const allFolded = sectionBoxes.every(isFolded);
  foldAllButton.dataset.i18n = allFolded ? 'sections.expandAll' : 'sections.collapseAll';
  foldAllButton.textContent = t(foldAllButton.dataset.i18n);
}

foldAllButton.addEventListener('click', () => {
  const fold = !sectionBoxes.every(isFolded); // something unfolded → fold everything
  for (const box of sectionBoxes) setFolded(box, fold);
  rememberFolded();
  paintFoldAllButton();
  drawScheme();
});

// A required field is missing when saving (e.g. the code): the browser
// cannot show its warning inside a folded section, so unfold it first.
// ("invalid" does not bubble up: true = catch it on its way down)
document.getElementById('experiment-form').addEventListener('invalid', (event) => {
  const box = event.target.closest('fieldset[data-section]');
  if (box && isFolded(box)) setFolded(box, false);
}, true);


// -------------------------------------------------------------
// SUMMARIES of the folded sections
// -------------------------------------------------------------

// The first lines of a long text (the rest is cut by styles.css)
function summaryText(text) {
  return create('p', 'summary-text', text);
}

// One function per section: it receives the form data (readForm, app.js)
// and returns what to show, or "" if the section is empty.
const SECTION_SUMMARIES = {
  general: (data) => [
    data.code,
    data.title,
    data.status ? t('status.' + data.status) : '',
    data.date,
  ].filter(Boolean).join(' · '),

  // One line per compound: "n-BuLi — Reactant · 1.2 eq · 2.4 mmol · 0.96 mL"
  components: (data) => {
    if (data.components.length === 0) return '';
    const list = create('ul', 'summary-list');
    for (const component of data.components) {
      const line = create('li');
      line.dataset.role = component.role; // coloured mark on the left (styles.css)
      line.append(
        create('strong', '', component.name || component.smiles),
        create('span', 'muted', componentSummary(component)), // (components.js)
      );
      list.append(line);
    }
    return list;
  },

  conditions: (data) => {
    const concentration = document.getElementById('concentration').textContent;
    return [
      data.temperature,
      data.time ? `${data.time} ${t('unit.' + (data.timeUnit || 'h'))}` : '',
      data.atmosphere === 'air' ? t('atmosphere.air') : ATMOSPHERE_LABELS[data.atmosphere],
      concentration !== '—' ? concentration : '',
    ].filter(Boolean).join(' · ');
  },

  procedure: (data) => data.procedure && summaryText(data.procedure),

  purification: (data) => {
    const method = data.purification ? t('purification.' + data.purification) : '';
    const text = [method, data.purificationDetails].filter(Boolean).join(': ');
    return text && summaryText(text);
  },

  notes: (data) => data.notes && summaryText(data.notes),
};

// Writes the summary of one section (only needed while it is folded)
function paintSectionSummary(box, data = readForm()) {
  const summary = box.querySelector('.section-summary');
  const makeSummary = SECTION_SUMMARIES[box.dataset.section];
  if (!summary || !makeSummary) return;
  const content = makeSummary(data);
  summary.innerHTML = '';
  if (!content) {
    summary.append(create('span', 'muted', t('sections.empty')));
  } else {
    summary.append(content); // append accepts a text or an element
  }
}

// All the folded sections (after typing, changing the language…)
function paintSectionSummaries() {
  if (activeView !== 'view-editor' || !current) return;
  const folded = sectionBoxes.filter(isFolded);
  if (folded.length === 0) return;
  const data = readForm(); // read once for all of them
  for (const box of folded) paintSectionSummary(box, data);
}

// After typing, wait a moment (app.js recalculates the table first)
let summaryTimer;
document.getElementById('experiment-form').addEventListener('input', () => {
  clearTimeout(summaryTimer);
  summaryTimer = setTimeout(paintSectionSummaries, 300);
});
