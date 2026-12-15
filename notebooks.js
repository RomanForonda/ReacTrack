// =============================================================
//  ReacTrack · notebooks.js
//  The lab NOTEBOOKS: one per project.
//
//  Each notebook is an object: { id, name, prefix, description, created }.
//  Each experiment knows which notebook it belongs to by its "notebookId".
//  The "current notebook" is the one shown in the Notebook tab.
// =============================================================

let notebooks = loadList(NOTEBOOKS_KEY);
let currentNotebookId = localStorage.getItem(CURRENT_NOTEBOOK_KEY);
let editingNotebook = null; // the one open in the edit window

function saveNotebooks() {
  saveList(NOTEBOOKS_KEY, notebooks);
  scheduleSync(); // (sync.js)
}

function currentNotebook() {
  return notebooks.find(n => n.id === currentNotebookId);
}

function findNotebook(id) {
  return notebooks.find(n => n.id === id);
}

function setCurrentNotebook(id) {
  currentNotebookId = id;
  localStorage.setItem(CURRENT_NOTEBOOK_KEY, id);
}

function notebookExperiments(id) {
  return experiments.filter(e => e.notebookId === id);
}

// Puts the data in order. Called at start-up and after importing:
//  - if there is no notebook at all, creates "My notebook";
//  - experiments without a notebook (from earlier versions) go to the current one;
//  - if the current notebook no longer exists, picks the first one.
function prepareNotebooks() {
  if (notebooks.length === 0) {
    notebooks.push({
      id: newId(),
      name: t('notebook.defaultName'),
      prefix: CODE_PREFIX,
      description: '',
      created: new Date().toISOString(),
    });
    saveNotebooks();
  }
  if (!currentNotebook()) {
    setCurrentNotebook(notebooks[0].id);
  }
  let changed = 0;
  for (const exp of experiments) {
    // (Someone else's reaction is never moved: it belongs to a shared notebook.)
    if (!findNotebook(exp.notebookId) && isMine(exp)) {
      exp.notebookId = currentNotebookId;
      exp.modified = new Date().toISOString();
      changed++;
    }
  }
  if (changed > 0) saveExperiments();
}

// Next free code of the notebook: if LIG-001 and LIG-004 exist → LIG-005.
function nextCode(notebook) {
  const prefix = notebook.prefix || CODE_PREFIX;
  let highest = 0;
  for (const exp of notebookExperiments(notebook.id)) {
    // Is the code "PREFIX-number"? Then we keep the number.
    const parts = (exp.code ?? '').match(/^(.*)-(\d+)$/);
    if (parts && parts[1] === prefix) {
      highest = Math.max(highest, Number(parts[2]));
    }
  }
  return `${prefix}-${String(highest + 1).padStart(3, '0')}`;
}

// Fills a <select> with the notebooks (to choose one).
// If "allText" is given, adds at the start an option with value "" for "all".
function fillNotebookSelect(select, allText) {
  const previousValue = select.value;
  select.innerHTML = '';
  if (allText) {
    select.append(new Option(allText, ''));
  }
  for (const notebook of notebooks) {
    select.append(new Option(notebook.name, notebook.id));
  }
  select.value = previousValue; // if it no longer exists, nothing is selected
  if (select.selectedIndex === -1) select.selectedIndex = 0;
}


// -------------------------------------------------------------
// "NOTEBOOKS" VIEW: one card per notebook
// -------------------------------------------------------------

function paintNotebooks() {
  const list = document.getElementById('notebook-list');
  list.innerHTML = '';

  for (const notebook of notebooks) {
    const own = notebookExperiments(notebook.id);
    // Most recent date among its experiments
    const last = own.map(e => e.date).filter(Boolean).sort().at(-1);

    const header = create('div', 'card-header');
    header.append(create('strong', '', notebook.name));
    const badges = create('span', 'card-status');
    const role = notebookRole(notebook.id); // shared? (sharing.js)
    // Badges with an icon (icons.js): globe = public, people = shared
    if (notebook.visibility === 'public') badges.append(withIcon('globe', t('notebookDialog.public'), 'status-badge badge-public'));
    if (role) badges.append(withIcon('users', t('role.' + role), 'status-badge badge-shared'));
    if (notebook.id === currentNotebookId) {
      badges.append(create('span', 'status-badge badge-current', t('notebooks.current')));
    }
    header.append(badges);

    const details = [
      t('notebooks.reactions', { count: own.length }),
      t('notebooks.codes', { prefix: notebook.prefix }),
    ];
    if (last) details.push(t('notebooks.last', { date: last }));

    const editButton = create('button', 'btn-edit', t('notebooks.edit'));
    editButton.type = 'button';
    editButton.hidden = !canEditNotebook(notebook); // only its owner (sharing.js)
    editButton.addEventListener('click', (event) => {
      event.stopPropagation(); // so the notebook is not opened as well
      openNotebookDialog(notebook);
    });

    // "Share" (owner) or "People" (the others): the window of sharing.js
    const shareButton = create('button', 'btn-edit',
      canEditNotebook(notebook) ? t('share.button') : t('share.people'));
    shareButton.type = 'button';
    shareButton.hidden = !syncClient;
    shareButton.addEventListener('click', (event) => {
      event.stopPropagation();
      openShareDialog(notebook);
    });

    const buttons = create('span', 'card-buttons');
    buttons.append(shareButton, editButton);
    const footer = create('div', 'card-footer');
    footer.append(create('span', 'muted', details.join(' · ')), buttons);

    const card = create('li', 'card');
    card.append(header);
    if (notebook.description) card.append(create('div', '', notebook.description));
    card.append(footer);

    // Tapping a notebook makes it the current one and opens it
    onCardActivate(card, () => { // also with the keyboard (app.js)
      setCurrentNotebook(notebook.id);
      showView('view-notebook');
    });
    list.append(card);
  }
}


// -------------------------------------------------------------
// WINDOW TO CREATE / EDIT A NOTEBOOK
// (a <dialog> in index.html: a small window on top of the page)
// -------------------------------------------------------------

const notebookDialog = document.getElementById('notebook-dialog');
const notebookForm = document.getElementById('notebook-form');

// notebook = null → create a new one
function openNotebookDialog(notebook = null) {
  editingNotebook = notebook;
  document.getElementById('notebook-dialog-title').textContent =
    notebook ? t('notebookDialog.editTitle') : t('notebookDialog.newTitle');
  notebookForm.elements.name.value = notebook?.name ?? '';
  notebookForm.elements.prefix.value = notebook?.prefix ?? '';
  notebookForm.elements.description.value = notebook?.description ?? '';
  // Private (default) or public: its "Done" reactions appear in Discover (discover.js)
  notebookForm.elements.visibility.value = notebook?.visibility ?? 'private';
  // Only an empty notebook can be deleted (so reactions are never lost)
  document.getElementById('btn-delete-notebook').hidden =
    !notebook || notebookExperiments(notebook.id).length > 0;
  notebookDialog.showModal();
}

document.getElementById('btn-new-notebook').addEventListener('click', () => {
  openNotebookDialog();
});

// "Save": the <form method="dialog"> closes the window by itself
notebookForm.addEventListener('submit', () => {
  const data = {
    name: notebookForm.elements.name.value.trim(),
    // Prefix in capitals and without spaces: "lig " → "LIG"
    prefix: notebookForm.elements.prefix.value.trim().toUpperCase().replace(/\s+/g, ''),
    description: notebookForm.elements.description.value.trim(),
    visibility: notebookForm.elements.visibility.value, // 'private' or 'public'
    modified: new Date().toISOString(), // date of the last change (for the synchronisation)
  };
  const becomesPublic = data.visibility === 'public' && editingNotebook?.visibility !== 'public';
  if (editingNotebook) {
    Object.assign(editingNotebook, data); // copies the new data on top
  } else {
    const created = { id: newId(), ...data, created: new Date().toISOString() };
    notebooks.push(created);
    setCurrentNotebook(created.id); // the new one becomes the current one
  }
  saveNotebooks();
  paintNotebooks();
  paintSidebar(); // (sidebar.js)
  if (activeView === 'view-notebook') paintNotebook(); // (app.js)
  // Just made public: without a public name, offer to fill it in (discover.js)
  if (becomesPublic) setTimeout(askForProfileIfMissing, 100);
});

document.getElementById('btn-cancel-notebook').addEventListener('click', () => {
  notebookDialog.close();
});

document.getElementById('btn-delete-notebook').addEventListener('click', () => {
  if (!confirm(t('notebookDialog.confirmDelete', { name: editingNotebook.name }))) return;
  notebooks = notebooks.filter(n => n !== editingNotebook);
  recordDeletion('notebook', editingNotebook.id, editingNotebook); // also on the other devices (sync.js)
  saveNotebooks();
  prepareNotebooks(); // in case it was the current one or the last one
  notebookDialog.close();
  paintNotebooks();
  paintSidebar(); // (sidebar.js)
});
