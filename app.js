// =============================================================
//  ReacTrack · app.js
//  Main BEHAVIOUR of the application (version 0.9).
//
//  General idea:
//   - Each experiment is a JavaScript object: { id, code, date, ... }.
//   - All the experiments are in the "experiments" list.
//   - That list is saved in the browser (localStorage) as JSON text.
//   - There are four "views" in index.html: notebook, notebooks, search
//     and editor. Only one is visible at a time (the others are "hidden").
//
//  Other files:
//   - i18n.js       → translations (English / Spanish)
//   - components.js → table of reagents, solvents and products
//   - characterization.js → spectra and analysis files (NMR, IR, MS…)
//   - storage.js   → where data is saved + conversion of old data
//   - notebooks.js  → notebooks (projects)
//   - search.js     → search across all notebooks
//   - backup.js     → full backup
//   - structures.js → drawing of molecules and schemes
//   - pubchem.js    → connection to PubChem
//   - files.js      → papers and photos (IndexedDB)
//   - theme.js      → light / dark mode
//   - structure-editor.js → drawing structures with the finger (JSME)
//   - substructure.js → search by substructure (RDKit)
//   - route.js      → linked reactions (synthetic route)
//   - timers.js     → reaction timers with alarm
//   - report.js     → print / PDF, Supporting Information, vial labels
//   - sync.js       → synchronisation between devices (Supabase account)
//   - decimal.js    → "1,5" in a number field works like "1.5"
//   - safety.js     → setting: show or hide the hazard pictograms (GHS)
//   - sections.js   → foldable sections of the editor, with their summaries
//   - editor-bar.js → bottom bar of the editor: ⋯ menu and "Unsaved changes"
//   - reactions.js  → the product worked out from the name of the reaction
//   - inventory.js  → the reagents the group has, with filters by structure
//   - splash.js     → welcome screen when the app opens
//   - feedback.js   → "Send feedback": report a problem or ask for something
// =============================================================


// -------------------------------------------------------------
// 1. SETTINGS YOU CAN CHANGE
// -------------------------------------------------------------

// Code prefix of the first notebook (each notebook has its own).
const CODE_PREFIX = 'EXP';

// "Simple" fields of the form. Each name matches a name="..." in
// index.html. If you add a new field to the HTML, add its name here
// and it will be saved and loaded automatically.
const FIELDS = [
  'code', 'date', 'title', 'status', 'notebookId', 'scale',
  'reactionType', 'temperature', 'time', 'timeUnit', 'atmosphere',
  'procedure', 'purification', 'purificationDetails', 'notes',
  'characterizationData', 'tags',
];


// -------------------------------------------------------------
// 2. SAVING AND LOADING DATA
// -------------------------------------------------------------

function saveExperiments() {
  saveList(EXPERIMENTS_KEY, experiments); // (storage.js)
  scheduleSync(); // copy to the cloud in a few seconds, if signed in (sync.js)
}

// Puts an experiment in the list: if it already exists (same id) it is
// replaced, otherwise it is added at the end.
function putInList(experiment) {
  const position = experiments.findIndex(e => e.id === experiment.id);
  if (position >= 0) {
    experiments[position] = experiment;
  } else {
    experiments.push(experiment);
  }
}

let experiments = loadList(EXPERIMENTS_KEY); // all the experiments
let current = null;                          // the one open in the editor
let hasUnsavedChanges = false;
let editorBase = null; // "modified" of the saved reaction when the editor was opened
let readOnly = false;                        // true = closed reaction, cannot be edited


// -------------------------------------------------------------
// 3. ELEMENTS OF THE PAGE
// -------------------------------------------------------------
// document.getElementById('x') finds the element with id="x" in index.html.

const experimentList = document.getElementById('experiment-list');
const emptyMessage = document.getElementById('empty-message');
const mainMenu = document.getElementById('main-menu');
const bottomNav = document.getElementById('bottom-nav'); // the same menu, at the bottom (phone)
const form = document.getElementById('experiment-form');
const scheme = document.getElementById('scheme');
const deleteButton = document.getElementById('btn-delete');
const saveButton = document.getElementById('btn-save');
const paperList = document.getElementById('paper-list');
const photoGallery = document.getElementById('photo-gallery');


// -------------------------------------------------------------
// 4. SMALL UTILITIES
// -------------------------------------------------------------

// Creates an HTML element. It uses textContent (not innerHTML) for the text:
// that way, if someone types "<" in a title, the page does not break.
function create(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

// Today's date as YYYY-MM-DD (local time, not UTC).
function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// Unique internal identifier (the user does not see it).
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Readable file size: 350 KB, 2.4 MB...
function formatSize(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

// Puts several parts in a line separated by " · ". Each part can be a
// text or an element (e.g. an icon with its text); empty parts are skipped.
// Example: joinParts(line, ['2026-12-01', withIcon('message', '2 comments')])
function joinParts(container, parts) {
  parts.filter(Boolean).forEach((part, index) => {
    if (index > 0) container.append(' · ');
    container.append(part);
  });
  return container;
}

// Tags of an experiment: "Suzuki, ligand " → ['Suzuki', 'ligand']
function tagsOf(exp) {
  return (exp.tags ?? '').split(',').map(tag => tag.trim()).filter(Boolean);
}

// Padlock icon (for closed reactions)
const LOCK_SVG = `<svg class="lock-icon" viewBox="0 0 24 24">
  <path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>`;


// -------------------------------------------------------------
// 5. NAVIGATION BETWEEN VIEWS (main menu)
// -------------------------------------------------------------

const VIEWS = ['view-notebook', 'view-notebooks', 'view-search', 'view-inventory',
  'view-discover', 'view-editor'];
let activeView = 'view-notebook';
let previousView = 'view-notebook'; // where "← Back" returns to from the editor

// Shows a view, hides the others and fills it with up-to-date data.
function showView(viewId) {
  if (activeView === 'view-editor' && viewId !== 'view-editor') {
    releaseTempUrls(); // leaving the editor: free photos and PDFs held in memory
    // Leaving the editor (saved, or the person chose to leave): nothing pending
    hasUnsavedChanges = false;
    clearDraft();
    editorClosedInHistory();
  }
  if (viewId === 'view-editor' && activeView !== 'view-editor') {
    previousView = activeView;
    editorOpenedInHistory();
  }
  activeView = viewId;

  for (const id of VIEWS) {
    document.getElementById(id).hidden = id !== viewId;
  }
  for (const button of [...mainMenu.querySelectorAll('button'), ...bottomNav.querySelectorAll('button')]) {
    button.classList.toggle('active', button.dataset.view === viewId);
  }

  paintView(viewId); // after showing it: the schemes need to be visible
  paintSidebar();    // (sidebar.js)
  window.scrollTo(0, 0);
}

// Fills a list view with up-to-date data.
function paintView(viewId) {
  if (viewId === 'view-notebook') paintNotebook();
  if (viewId === 'view-notebooks') paintNotebooks();
  if (viewId === 'view-search') paintSearch();
  if (viewId === 'view-inventory') paintInventory(); // (inventory.js)
  if (viewId === 'view-discover') paintDiscover(); // (discover.js)
}

// The side menu and the bottom bar (phone) work the same way
for (const menu of [mainMenu, bottomNav]) {
  menu.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button && canLeaveEditor()) showView(button.dataset.view); // canLeaveEditor: sidebar.js
  });
}

// After changing the language (i18n.js): redraw the texts written by
// JavaScript. Unsaved changes in the editor are kept.
function refreshTexts() {
  paintEmptyStates();         // the empty screens (empty.js)
  paintReactionSuggestions(); // names of the reactions (reactions.js)
  paintTimers();    // (timers.js)
  paintSyncPanel(); // (sync.js)
  paintSidebar();   // (sidebar.js)
  if (activeView === 'view-editor') {
    repaintComponentTexts(); // (components.js)
    applyReadOnly();
    drawScheme();
    paintAttachments();
    paintSectionSummaries(); // (sections.js)
    paintFoldAllButton();
    paintSaveState();        // (editor-bar.js)
  } else {
    paintView(activeView);
  }
}


// -------------------------------------------------------------
// 6. "NOTEBOOK" VIEW: the reactions of the current notebook
// -------------------------------------------------------------

function paintNotebook() {
  const notebook = currentNotebook();
  document.getElementById('current-notebook-name').textContent = notebook.name;
  document.getElementById('current-notebook-description').textContent = notebook.description;
  paintNotebookSharing(notebook); // shared? my role? (sharing.js)

  const all = notebookExperiments(notebook.id);
  paintTagFilter(all);

  // Filters: status and tag
  const status = notebookFilterStatus.value;
  const tag = notebookFilterTag.value;
  const own = all.filter(exp => (!status || exp.status === status) && (!tag || tagsOf(exp).includes(tag)));

  // Order: by date (newest or oldest first) or by code
  const order = notebookSort.value;
  if (order === 'code') {
    own.sort((a, b) => (a.code || '').localeCompare(b.code || '', undefined, { numeric: true }));
  } else {
    own.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.created || '').localeCompare(b.created || ''));
    if (order === 'newest') own.reverse();
  }

  experimentList.innerHTML = ''; // empty it before drawing again
  for (const exp of own) {
    experimentList.append(createExperimentCard(exp));
  }
  emptyMessage.hidden = all.length > 0;
  document.getElementById('no-matches').hidden = all.length === 0 || own.length > 0;
}

const notebookFilterStatus = document.getElementById('notebook-filter-status');
const notebookFilterTag = document.getElementById('notebook-filter-tag');
const notebookSort = document.getElementById('notebook-sort');
for (const select of [notebookFilterStatus, notebookFilterTag, notebookSort]) {
  select.addEventListener('change', paintNotebook);
}

// All the tags used (sorted), for the filter and the suggestions while typing
function allTags(list) {
  return [...new Set(list.flatMap(tagsOf))].sort((a, b) => a.localeCompare(b));
}

function paintTagFilter(list) {
  const chosen = notebookFilterTag.value;
  notebookFilterTag.innerHTML = '';
  notebookFilterTag.append(new Option(t('notebook.allTags'), ''));
  for (const tag of allTags(list)) notebookFilterTag.append(new Option('# ' + tag, tag));
  notebookFilterTag.value = chosen;
  if (notebookFilterTag.selectedIndex === -1) notebookFilterTag.selectedIndex = 0;
  notebookFilterTag.hidden = notebookFilterTag.options.length === 1; // no tags yet
}

// Suggestions of the "Tags" field: the ones already used, after what is typed.
// Example: typing "Suzuki, " suggests "Suzuki, ligand", "Suzuki, scale-up"…
function paintTagSuggestions() {
  const typed = form.elements.tags.value.split(',').map(tag => tag.trim());
  const start = typed.slice(0, -1).join(', ');
  const list = document.getElementById('tag-suggestions');
  list.innerHTML = '';
  for (const tag of allTags(experiments)) {
    if (typed.includes(tag)) continue;
    list.append(new Option(start ? `${start}, ${tag}` : tag));
  }
}

// A card that opens something: with a click/tap, and also with the keyboard
// (Tab reaches it, Enter or Space opens it), for people who do not use a
// mouse or use a screen reader. The buttons inside the card still work alone.
function onCardActivate(card, action) {
  card.tabIndex = 0;
  card.classList.add('card-clickable');
  card.addEventListener('click', action);
  card.addEventListener('keydown', (event) => {
    if (event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault(); // Space would scroll the page
    card.click(); // a real click: the checks of whoever listens (e.g. route.js) also run
  });
}

// Card of an experiment (used here and in the search).
function createExperimentCard(exp, showNotebook = false) {
  const statusBadge = create('span', 'status-badge', t('status.' + exp.status));
  statusBadge.dataset.status = exp.status; // styles.css uses it for the colour

  const right = create('span', 'card-status');
  if (exp.closed) {
    right.innerHTML = LOCK_SVG; // our own HTML: safe
    right.title = t('card.closed');
  }
  right.append(statusBadge);

  const header = create('div', 'card-header');
  header.append(create('strong', '', exp.code), right);

  // Bottom line: (notebook), date, author, yield, papers and photos
  const details = [exp.date, authorLabel(exp)]; // author: only in shared notebooks (sharing.js)
  if (showNotebook) details.unshift(findNotebook(exp.notebookId)?.name); // unshift: at the start
  const openComments = syncState.openComments[exp.id];
  if (openComments) details.push(withIcon('message', t('card.comments', { count: openComments }))); // (icons.js)
  // Reproducibility: "(tick) 2 · (cross) 1" (sharing.js)
  const reports = syncState.reportCounts[exp.id];
  if (reports) details.push(reportSummaryShort(reports));
  const yields = (exp.components ?? [])
    .filter(c => c.role === 'product')
    .map(componentYield)
    .filter(Number.isFinite);
  if (yields.length) {
    details.push(t('card.yield', { value: yields.map(y => y.toFixed(0) + ' %').join(' / ') }));
  }
  const attachments = exp.attachments ?? [];
  const paperCount = attachments.filter(a => a.category === 'paper').length;
  const photoCount = attachments.filter(a => a.category === 'photo').length;
  const spectrumCount = attachments.filter(a => a.category === 'characterization').length;
  if (spectrumCount) details.push(t('card.spectra', { count: spectrumCount }));
  if (paperCount) details.push(t('card.papers', { count: paperCount }));
  if (photoCount) details.push(t('card.photos', { count: photoCount }));

  const miniScheme = create('div', 'scheme compact');

  const card = create('li', 'card');
  card.dataset.status = exp.status; // coloured line on the left (styles.css)
  card.append(
    header,
    create('div', '', exp.title || t('card.untitled')),
    miniScheme,
    joinParts(create('div', 'muted'), details),
  );
  const tags = tagsOf(exp);
  if (tags.length) {
    const tagLine = create('div', 'tag-line');
    for (const tag of tags) tagLine.append(create('span', 'tag', '# ' + tag));
    card.append(tagLine);
  }
  // structuredClone makes a copy: edits do not touch the original until "Save".
  onCardActivate(card, () => openEditor(structuredClone(exp))); // click, or Enter with the keyboard

  // The scheme is drawn when the card is about to be seen (structures.js)
  drawMiniSchemeLater(miniScheme, exp);
  return card;
}


// -------------------------------------------------------------
// 7. EDITOR VIEW
// -------------------------------------------------------------

function openEditor(experiment) {
  current = experiment;
  clearDraft(); // the draft of the reaction open before (if any) is no longer wanted
  // To notice on saving if it changed meanwhile (synchronisation): see saveCurrent
  editorBase = experiments.find(e => e.id === experiment.id)?.modified ?? null;
  // Read only: closed, or someone else's reaction in a shared notebook (sharing.js)
  readOnly = Boolean(experiment.closed) || !canEdit(experiment);

  // Options of the notebook selector (before filling in the fields):
  // not the notebooks where I am only a reader (except its own one)
  fillNotebookSelect(form.elements.notebookId);
  for (const option of [...form.elements.notebookId.options]) {
    if (!canCreateIn(option.value) && option.value !== experiment.notebookId) option.remove();
  }

  // Fill in the simple fields
  for (const field of FIELDS) {
    setFieldValue(form.elements[field], experiment[field] ?? '');
  }

  // Fill in the components table (one empty row if there are none)
  componentsBody.innerHTML = '';
  for (const component of experiment.components ?? []) {
    addComponentRow(component);
  }
  if (componentsBody.rows.length === 0) {
    addComponentRow();
  }

  // Papers and photos
  experiment.attachments = experiment.attachments ?? [];
  pendingFiles.clear();
  filesToDelete = [];
  paintAttachments();

  showTab('panel-data');
  applyReadOnly();
  recalculateComponents();
  hasUnsavedChanges = false;
  setMoreMenu(false); // the ⋯ menu closed (editor-bar.js)
  // Folded sections as last time; a reaction never saved: all unfolded (sections.js)
  prepareSections(!experiments.some(e => e.id === experiment.id));
  showView('view-editor');
  drawScheme();
  paintSectionSummaries(); // (sections.js)
  paintSaveState();        // "Saved ✓"… (editor-bar.js)
  paintTagSuggestions();
  loadMissingSafety(); // pictograms of older compounds (components.js)
  paintComments(); // comments of the group, if the notebook is shared (sharing.js)
  paintReactionSharing(); // "Share reaction" button (sharing.js)
  paintReports(); // reproducibility reports (sharing.js)
}

// Puts a value in a field of the form.
function setFieldValue(element, value) {
  // A group of radio buttons (the Status buttons): check the one with that
  // value, or the first one if there is none (older reactions)
  if (element instanceof RadioNodeList) {
    const options = [...element];
    const chosen = options.find(option => option.value === value) ?? options[0];
    for (const option of options) option.checked = option === chosen;
    return;
  }
  element.value = value;
  // A <select> without a saved value (older experiments) → first option
  if (element.tagName === 'SELECT' && element.selectedIndex === -1) {
    element.selectedIndex = 0;
  }
}

// Everything that is in the form right now, as an object.
function readForm() {
  const data = {};
  for (const field of FIELDS) {
    data[field] = form.elements[field].value;
  }
  data.components = readComponents();
  return data;
}

// Reaction scheme of the editor, with whatever is in the form right now.
// (The function that builds it is in structures.js.)
function drawScheme() {
  const drawn = buildScheme(scheme, readForm());
  document.getElementById('no-scheme').hidden = drawn;
  paintRoute(); // reactions before and after this one (route.js)
}

// Redrawing on every key press would be a waste: we wait until 400 ms
// pass without typing and then redraw just once.
let schemeTimer;
function scheduleScheme() {
  clearTimeout(schemeTimer);
  schemeTimer = setTimeout(drawScheme, 400);
}

// Copies what is in the form to the current experiment and saves it.
// It is "async" because saving files in IndexedDB takes a moment.
async function saveCurrent() {
  Object.assign(current, readForm()); // copies all the form data
  current.modified = new Date().toISOString(); // date and time of the last edit

  // Did the saved reaction change WHILE it was open here? (a synchronisation
  // brought the version of another device or of a colleague). Then mine
  // must not overwrite it: it is saved as a new reaction "(conflict)".
  const saved = experiments.find(e => e.id === current.id);
  // (saved === current: it is the same object, already saved from this editor)
  const changedMeanwhile = saved && saved !== current && editorBase && saved.modified !== editorBase;
  if (changedMeanwhile) {
    // files that the other version still uses are not deleted
    filesToDelete = filesToDelete.filter(id => !(saved.attachments ?? []).some(a => a.id === id));
  }

  // Files first. If they fail (e.g. out of space), an error is thrown
  // and the experiment is not saved half-way.
  for (const [id, file] of pendingFiles) {
    await saveFile(id, file);
  }
  if (changedMeanwhile) {
    for (const id of filesToDelete) await deleteFile(id);
    pendingFiles.clear();
    filesToDelete = [];
    keepConflictCopy(current, saved); // (sync.js)
    conflictsFound = 0;               // (told right here, not after the synchronisation)
    saveExperiments();
    hasUnsavedChanges = false;
    alert(t('editor.changedMeanwhile'));
    return;
  }
  for (const id of filesToDelete) {
    await deleteFile(id);
    recordFileDeletion(id, current.ownerId); // also from the cloud (sync.js)
  }
  pendingFiles.clear();
  filesToDelete = [];

  recordClosing();
  putInList(current);
  saveExperiments();
  editorBase = current.modified; // (if it is saved again without closing the editor)
  hasUnsavedChanges = false;
  clearDraft();
}


// -------------------------------------------------------------
// 8. CLOSED REACTIONS (read only)
//   When a reaction is saved as "Done" it is closed: it cannot be changed
//   without unlocking it, and every closing/unlocking is written down in
//   its history, like a signed paper notebook.
//   History entries: { date, action: 'closed' | 'unlocked' | 'reopened', status }
// -------------------------------------------------------------

// Writes down in the history whether the reaction is closed or reopened on saving.
function recordClosing() {
  const now = new Date().toISOString();
  current.history = current.history ?? [];
  if (current.status === 'done') {
    current.closed = now;
    current.history.push({ date: now, action: 'closed' });
  } else if (current.closed) {
    delete current.closed;
    current.history.push({ date: now, action: 'reopened', status: current.status });
  }
}

// Turns editing on or off and shows the closed-reaction banner.
function applyReadOnly() {
  // A <fieldset disabled> disables all the fields and buttons inside it
  for (const group of form.querySelectorAll('.panel fieldset')) {
    group.disabled = readOnly;
  }
  saveButton.hidden = readOnly;
  // "Delete" only if it can be edited and the reaction was already saved
  deleteButton.hidden = readOnly || !experiments.some(e => e.id === current.id);

  // Someone else's reaction (shared notebook): whose it is and what I can do
  const editable = canEdit(current);
  const sharedBanner = document.getElementById('shared-banner');
  sharedBanner.hidden = editable;
  if (!editable) {
    const role = notebookRole(current.notebookId);
    const key = current.isPublic ? 'discover.readOnly' // opened from Discover
      : role === 'reader' ? 'share.readOnlyReader'
      : role ? 'share.readOnly'
      : 'share.readOnlyExternal'; // a single reaction shared with me
    sharedBanner.textContent = t(key, { author: authorLabel(current) });
  }
  // My reaction in a PUBLIC notebook: say that "Done" publishes it in Discover
  // (only MY reactions of a public notebook are published: see is_public_reaction in the SQL)
  document.getElementById('public-note').hidden = !editable || !isPublicNotebook(current.notebookId)
    || !isMine(current) || !isMine(findNotebook(current.notebookId) ?? {});

  const banner = document.getElementById('closed-banner');
  banner.hidden = !current.closed;
  if (!current.closed) return;

  document.getElementById('closed-text').textContent = readOnly
    ? t('closed.readOnly', { date: formatDateTime(current.closed) })
    : t('closed.unlocked');
  document.getElementById('btn-unlock').hidden = !readOnly || !editable;

  const history = document.getElementById('closed-history');
  history.innerHTML = '';
  for (const entry of current.history ?? []) {
    const action = t('history.' + entry.action, { status: t('status.' + entry.status) });
    history.append(create('li', '', `${formatDateTime(entry.date)} · ${action}`));
  }
}

document.getElementById('btn-unlock').addEventListener('click', () => {
  if (!confirm(t('closed.confirmUnlock'))) return;
  readOnly = false;
  current.history = current.history ?? [];
  current.history.push({ date: new Date().toISOString(), action: 'unlocked' });
  hasUnsavedChanges = true;
  applyReadOnly();
});


// -------------------------------------------------------------
// 9. DUPLICATE (repeat a reaction or change its scale)
// -------------------------------------------------------------

function duplicateCurrent() {
  if (hasUnsavedChanges && !confirm(t('duplicate.confirmUnsaved'))) return;
  const data = readForm();

  // Ask for the scale of the copy (if the reaction has a scale)
  const currentScale = parseFloat(data.scale);
  let factor = 1;
  if (currentScale > 0) {
    const answer = prompt(t('duplicate.askScale', { scale: currentScale }), currentScale);
    if (answer === null) return; // "Cancel" was pressed
    const newScale = parseFloat(answer.replace(',', '.'));
    if (!(newScale > 0)) {
      alert(t('duplicate.invalidScale'));
      return;
    }
    factor = newScale / currentScale;
    data.scale = String(newScale);
  }

  // The copy goes to the same notebook… unless I am only a reader there:
  // then to the first notebook where I can create reactions.
  let notebook = findNotebook(data.notebookId) ?? currentNotebook();
  if (!canCreateIn(notebook.id)) notebook = notebooks.find(n => canCreateIn(n.id));
  if (!notebook) {
    alert(t('share.readerCannotCreate'));
    return;
  }
  const note = factor === 1
    ? t('duplicate.note', { code: current.code })
    : t('duplicate.noteScaled', { code: current.code, factor: formatNumber(factor, 3) });
  openEditor({
    ...data, // "..." copies all the reaction data here
    id: newId(),
    notebookId: notebook.id,
    code: nextCode(notebook),
    date: today(),
    status: 'planned',
    components: scaleComponents(data.components, factor), // (components.js)
    notes: note,
    attachments: [],
    created: new Date().toISOString(),
  });
  hasUnsavedChanges = true; // the copy is not saved yet
}

document.getElementById('btn-duplicate').addEventListener('click', duplicateCurrent);


// -------------------------------------------------------------
// 10. TABS, PAPERS AND PHOTOS
// -------------------------------------------------------------

// Shows one panel (tab) and hides the others.
function showTab(panelId) {
  for (const panel of form.querySelectorAll('.panel')) {
    panel.hidden = panel.id !== panelId;
  }
  for (const tab of form.querySelectorAll('.tab')) {
    tab.classList.toggle('active', tab.dataset.panel === panelId);
  }
}

// Added files are not saved until "Save" is pressed.
// Meanwhile they stay here, in memory:
const pendingFiles = new Map(); // id → new file, not saved yet
let filesToDelete = [];         // ids of removed files, deleted on saving

// To show a saved file, the browser creates a temporary address
// "blob:...". We note them down to free them when no longer needed.
let tempUrls = [];
let paintTurn = 0;

function releaseTempUrls() {
  paintTurn++; // cancels a painting that was half-way
  for (const url of tempUrls) URL.revokeObjectURL(url);
  tempUrls = [];
}

// Adds the chosen files to "current" (category: 'paper', 'photo' or 'characterization').
// "detailsFor" (optional) returns extra data for each file, e.g. { technique: 'nmr1h' }.
// Files bigger than MAX_FILE_SIZE are not accepted: the cloud refuses them
// (limit set in supabase-sharing.sql), and so they would stay on one device only.
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
function addAttachments(files, category, detailsFor = () => ({})) {
  const tooBig = [...files].filter(file => file.size > MAX_FILE_SIZE);
  if (tooBig.length) {
    alert(t('attachments.tooBig', { names: tooBig.map(f => f.name).join(', '), max: 50 }));
  }
  for (const file of [...files].filter(file => file.size <= MAX_FILE_SIZE)) {
    const id = newId();
    current.attachments.push({
      id,
      name: file.name,
      type: file.type,
      size: file.size,
      category,
      date: today(),
      ...detailsFor(file),
    });
    pendingFiles.set(id, file);
  }
  hasUnsavedChanges = true;
  paintAttachments();
}

function removeAttachment(id) {
  const attachment = current.attachments.find(a => a.id === id);
  if (!confirm(t('attachments.confirmRemove', { name: attachment.name }))) return;

  current.attachments = current.attachments.filter(a => a.id !== id);
  if (pendingFiles.has(id)) {
    pendingFiles.delete(id); // it was never saved
  } else {
    filesToDelete.push(id);  // it will really be deleted when "Save" is pressed
  }
  hasUnsavedChanges = true;
  paintAttachments();
}

// ✕ button to remove an attachment.
function createRemoveAttachmentButton(id) {
  const button = create('button', 'btn-remove remove-attachment');
  button.append(icon('close')); // ✕ (icons.js)
  button.type = 'button';
  button.title = t('attachments.remove');
  button.dataset.id = id;
  return button;
}

// Draws the list of papers and the photo gallery.
async function paintAttachments() {
  releaseTempUrls();
  const turn = paintTurn;

  // 1) Get an address for each file (from memory or from IndexedDB)
  const urls = new Map();
  for (const attachment of current.attachments) {
    try {
      // From memory, from this device, or downloaded from the cloud (sync.js)
      const file = pendingFiles.get(attachment.id) ?? await readFileAnywhere(attachment, current.ownerId);
      if (file) urls.set(attachment.id, URL.createObjectURL(file));
    } catch (error) {
      // If it cannot be read, it is shown without a link.
    }
  }
  // If another painting was requested meanwhile (or the editor was closed), this one is void
  if (turn !== paintTurn) {
    for (const url of urls.values()) URL.revokeObjectURL(url);
    return;
  }
  tempUrls = [...urls.values()];

  const papers = current.attachments.filter(a => a.category === 'paper');
  const photos = current.attachments.filter(a => a.category === 'photo');
  const spectra = current.attachments.filter(a => a.category === 'characterization');

  // 1b) Characterization: drawn by characterization.js
  paintCharacterization(spectra, urls);

  // 2) Papers: one row per PDF. Tapping the name opens it in another tab.
  paperList.innerHTML = '';
  for (const paper of papers) {
    const name = create('a', 'attachment-name', paper.name);
    if (urls.has(paper.id)) {
      name.href = urls.get(paper.id);
      name.target = '_blank';
    } else {
      name.textContent += t('attachments.notOnDevice');
    }
    const row = create('li', 'attachment');
    row.append(
      name,
      create('span', 'muted', formatSize(paper.size)),
      createRemoveAttachmentButton(paper.id),
    );
    paperList.append(row);
  }

  // 3) Photos: one thumbnail per photo. Tapping it opens it full size.
  photoGallery.innerHTML = '';
  for (const photo of photos) {
    const figure = create('figure', 'photo');
    if (urls.has(photo.id)) {
      const link = create('a');
      link.href = urls.get(photo.id);
      link.target = '_blank';
      const image = create('img');
      image.src = urls.get(photo.id);
      image.alt = photo.name;
      image.loading = 'lazy';
      link.append(image);
      figure.append(link);
    } else {
      figure.append(create('div', 'photo-missing', t('attachments.missing')));
    }
    // Below the photo: its caption ("TLC after 1 h", "Setup"…), with suggestions.
    // The file name stays as the tooltip.
    figure.title = photo.name;
    const caption = create('input', 'photo-caption');
    caption.value = photo.caption ?? '';
    caption.dataset.id = photo.id;
    caption.placeholder = t('photos.captionPlaceholder');
    caption.setAttribute('aria-label', t('photos.captionPlaceholder'));
    caption.setAttribute('list', 'photo-caption-suggestions');
    caption.maxLength = 200;
    const figcaption = create('figcaption');
    figcaption.append(caption);
    figure.append(figcaption, createRemoveAttachmentButton(photo.id));
    photoGallery.append(figure);
  }

  // 4) Tab counters and "no ... yet" messages
  document.getElementById('counter-characterization').textContent = spectra.length || '';
  document.getElementById('no-characterization').hidden = spectra.length > 0;
  document.getElementById('counter-papers').textContent = papers.length || '';
  document.getElementById('counter-photos').textContent = photos.length || '';
  document.getElementById('no-papers').hidden = papers.length > 0;
  document.getElementById('no-photos').hidden = photos.length > 0;
}


// -------------------------------------------------------------
// 11. EVENTS: what happens when buttons are pressed or text is typed
// -------------------------------------------------------------

// There are several "New reaction" buttons (side bar, top bar, notebook):
// all of them have the class "new-reaction".
document.querySelectorAll('.new-reaction').forEach(button => button.addEventListener('click', () => {
  if (!canLeaveEditor()) return;
  // A reader of a shared notebook cannot add reactions to it (sharing.js)
  if (!canCreateIn(currentNotebookId)) {
    alert(t('share.readerCannotCreate'));
    return;
  }
  openEditor({
    id: newId(),
    notebookId: currentNotebookId,
    code: nextCode(currentNotebook()),
    date: today(),
    status: 'planned',
    components: [],
    attachments: [],
    created: new Date().toISOString(),
  });
}));

// A single "listener" for the clicks inside the form:
// ✕ buttons (table and attachments) and tabs.
form.addEventListener('click', (event) => {
  const target = event.target;

  if (target.classList.contains('remove-attachment')) {
    removeAttachment(target.dataset.id);
  } else if (target.classList.contains('btn-remove')) {
    target.closest('tr').remove();
    recalculateComponents();
    drawScheme();
    hasUnsavedChanges = true;
  }

  // closest: in case the text (the <span>) inside the tab is pressed
  const tab = target.closest('.tab');
  if (tab) {
    // Far down the page (the tabs are stuck at the top)? Then the new tab is
    // shown from its beginning, not half-way down
    const tabs = tab.closest('.tabs');
    const stuck = tabs.getBoundingClientRect().top <= parseFloat(getComputedStyle(tabs).top) + 1;
    showTab(tab.dataset.panel);
    if (stuck) document.getElementById(tab.dataset.panel).scrollIntoView({ block: 'start' });
    // The scheme can only be fitted properly if it is visible: redraw it on return
    if (tab.dataset.panel === 'panel-data') drawScheme();
  }
});

// Choosing files → add them to the experiment
document.getElementById('input-papers').addEventListener('change', (event) => {
  addAttachments(event.target.files, 'paper');
  event.target.value = ''; // allows choosing the same file again
});

document.getElementById('input-photos').addEventListener('change', (event) => {
  addAttachments(event.target.files, 'photo');
  event.target.value = '';
});

// Typing the caption of a photo → keep it in the photo's data
// (it is saved, and synchronised, with the reaction when "Save" is pressed)
photoGallery.addEventListener('input', (event) => {
  if (!event.target.classList.contains('photo-caption')) return;
  const photo = current.attachments.find(a => a.id === event.target.dataset.id);
  if (photo) photo.caption = event.target.value.trim();
  hasUnsavedChanges = true;
});

// If a required field (the code) is missing when "Save" is pressed,
// go back to the "Experiment" tab so the warning can be seen.
saveButton.addEventListener('click', () => {
  if (!form.checkValidity()) {
    showTab('panel-data');
  }
});

// "Insert time": writes [14:35] where the cursor is in the procedure,
// to note down what was done and when ("[14:35] added the catalyst").
document.getElementById('btn-insert-time').addEventListener('click', () => {
  const procedure = form.elements.procedure;
  const now = new Date();
  const time = `[${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}] `;
  const position = procedure.selectionStart ?? procedure.value.length;
  const before = procedure.value.slice(0, position);
  const after = procedure.value.slice(procedure.selectionEnd ?? position);
  const newLine = before && !before.endsWith('\n') ? '\n' : ''; // always at the start of a line
  procedure.value = before + newLine + time + after;
  const cursor = (before + newLine + time).length;
  procedure.focus();
  procedure.setSelectionRange(cursor, cursor);
  hasUnsavedChanges = true;
});

form.elements.tags.addEventListener('input', paintTagSuggestions);

// Pressing Enter in a field does not save the form: it just finishes typing.
form.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
    event.preventDefault();
    event.target.blur(); // leaving the field fires "change"
  }
});

// Anything typed in the form → recalculate and redraw the scheme.
form.addEventListener('input', () => {
  recalculateComponents();
  scheduleScheme();
  hasUnsavedChanges = true;
  scheduleDraft(); // a copy in case the app is closed without saving (section 15)
});

form.addEventListener('submit', async (event) => {
  event.preventDefault(); // stops the browser from reloading the page
  if (form.elements.status.value === 'done' && !confirm(t('editor.confirmDone'))) {
    return;
  }
  // The code already used by another reaction of the same notebook? (e.g. the
  // notebook was changed in the form, or a colleague created one meanwhile)
  const code = form.elements.code.value.trim();
  const notebookId = form.elements.notebookId.value;
  const taken = experiments.some(e => e.id !== current.id && e.notebookId === notebookId && e.code === code);
  const notebook = findNotebook(notebookId);
  if (taken && notebook) {
    const next = nextCode(notebook);
    if (confirm(t('editor.codeTaken', { code, next }))) form.elements.code.value = next;
  }
  saveButton.disabled = true; // avoids saving twice with a double click
  try {
    // A PubChem search still running (name typed just now)? Wait for it, at
    // most 8 seconds, so its MW and SMILES are saved too (components.js)
    if (pendingLookups.size) {
      await Promise.race([Promise.allSettled([...pendingLookups]), new Promise(r => setTimeout(r, 8000))]);
    }
    await saveCurrent();
    showView(previousView);
  } catch (error) {
    alert(t('editor.saveError', { error: error.message }));
  } finally {
    saveButton.disabled = false;
  }
});

document.getElementById('btn-back').addEventListener('click', () => {
  if (hasUnsavedChanges && !confirm(t('editor.confirmLeave'))) {
    return;
  }
  showView(previousView);
});

deleteButton.addEventListener('click', () => {
  if (!confirm(t('editor.confirmDelete', { code: current.code }))) {
    return;
  }
  // Also delete its papers and photos (the saved ones)
  const saved = experiments.find(e => e.id === current.id);
  for (const attachment of saved.attachments ?? []) {
    deleteFile(attachment.id).catch(() => {}); // if one fails, nothing serious happens
    recordFileDeletion(attachment.id, saved.ownerId);
  }
  recordDeletion('experiment', current.id, saved); // so it is also deleted on the other devices
  experiments = experiments.filter(e => e.id !== current.id);
  saveExperiments();
  showView(previousView);
});


// -------------------------------------------------------------
// 12. SETTINGS WINDOW (language, theme, install, account)
// -------------------------------------------------------------

const settingsDialog = document.getElementById('settings-dialog');
document.getElementById('btn-settings').addEventListener('click', () => settingsDialog.showModal());
document.getElementById('btn-close-settings').addEventListener('click', () => settingsDialog.close());


// -------------------------------------------------------------
// 13. APP ON THE PHONE (PWA): works offline and can be installed
//   sw.js (the "service worker") keeps a copy of the app files, so it
//   opens without internet. It only works from a web address (https),
//   not when index.html is opened as a file.
// -------------------------------------------------------------

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {}); // without it the app still works
}

// Chrome / Edge / Android offer their own "Install" button.
// (On iPhone: Share → "Add to Home Screen", explained in #install-hint.)
let installPrompt = null;
const installButton = document.getElementById('btn-install');
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // we show our own button instead
  installPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener('click', async () => {
  installButton.hidden = true;
  await installPrompt?.prompt();
  installPrompt = null;
});
window.addEventListener('appinstalled', () => { installButton.hidden = true; });


// -------------------------------------------------------------
// 14. LINKS TO A REACTION (…/index.html#exp=ID, e.g. from a vial QR code)
// -------------------------------------------------------------

function openFromAddress() {
  const id = new URLSearchParams(location.hash.slice(1)).get('exp');
  if (!id) return;
  history.replaceState(null, '', location.pathname + location.search); // clears "#exp=…"
  const exp = experiments.find(e => e.id === id);
  if (!exp) {
    alert(t('labels.notFound'));
    return;
  }
  if (activeView === 'view-editor' && hasUnsavedChanges && !confirm(t('editor.confirmLeave'))) return;
  openEditor(structuredClone(exp));
}
window.addEventListener('hashchange', openFromAddress);


// -------------------------------------------------------------
// 15. DO NOT LOSE WHAT IS TYPED
//   - Closing or reloading the tab with changes not saved: the browser asks.
//   - The "back" button of the phone (or of the browser) in the editor:
//     the same question as the "← Back" button of the app.
//   - A DRAFT is kept while typing. If the app is closed anyway (on the
//     iPhone the browser does not ask), next time it offers to recover it.
// -------------------------------------------------------------

const DRAFT_KEY = 'reactrack-draft';
let draftTimer;

// Called while typing in the editor: saves the draft after 1 second quiet
function scheduleDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraftNow, 1000);
}

function saveDraftNow() {
  clearTimeout(draftTimer);
  if (activeView !== 'view-editor' || !current || readOnly) return;
  // Files not saved yet are not in the draft (only the saved ones)
  const saved = experiments.find(e => e.id === current.id);
  const exp = { ...current, ...readForm(), attachments: saved?.attachments ?? [] };
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ exp, when: new Date().toISOString() }));
  } catch (error) {
    // no space: there is simply no draft
  }
}

function clearDraft() {
  clearTimeout(draftTimer);
  localStorage.removeItem(DRAFT_KEY);
}

// At start-up: is there a draft left from last time?
function offerDraft() {
  const draft = readSaved(DRAFT_KEY, null); // (storage.js)
  if (!draft?.exp) return;
  const what = draft.exp.code || draft.exp.title || t('card.untitled');
  if (!confirm(t('draft.recover', { what, date: formatDateTime(draft.when) }))) {
    clearDraft();
    return;
  }
  openEditor(draft.exp);
  hasUnsavedChanges = true; // it still has to be saved with "Save"
  saveDraftNow();
}

// Closing / reloading the tab with changes not saved
window.addEventListener('beforeunload', (event) => {
  if (activeView === 'view-editor' && hasUnsavedChanges) {
    saveDraftNow();
    event.preventDefault();
    event.returnValue = ''; // (older browsers need this to ask)
  }
});

// "Back" of the phone: opening the editor adds a step to the browser history,
// so "back" closes the editor (asking first) instead of closing the app.
let ignoreNextPop = false;
function editorOpenedInHistory() {
  if (!history.state?.editor) history.pushState({ editor: true }, '');
}
function editorClosedInHistory() {
  if (history.state?.editor) {
    ignoreNextPop = true; // the "back" we do ourselves must not be handled below
    history.back();
  }
}
window.addEventListener('popstate', () => {
  if (ignoreNextPop) {
    ignoreNextPop = false;
    return;
  }
  if (activeView !== 'view-editor') return;
  if (hasUnsavedChanges && !confirm(t('editor.confirmLeave'))) {
    history.pushState({ editor: true }, ''); // stays in the editor
    return;
  }
  showView(previousView);
});


// -------------------------------------------------------------
// 16. START-UP
// -------------------------------------------------------------
prepareNotebooks(); // (notebooks.js)
paintReactionSuggestions(); // the reactions it knows how to draw (reactions.js)
paintEmptyStates(); // what an empty list says and offers (empty.js)
document.getElementById('app-version').textContent = t('settings.version', { version: APP_VERSION });
showView('view-notebook');
startSplash(); // welcome screen (splash.js)
startSync(); // account and synchronisation, if config.js is filled in (sync.js)
openFromAddress();
offerDraft();
