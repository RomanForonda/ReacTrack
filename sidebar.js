// =============================================================
//  ReacTrack · sidebar.js
//  The SIDE BAR on the left: new reaction, menu, notebooks, recent
//  reactions and the account. Plus the title of the top bar.
//
//  Computer (900 px or wider): the bar is always visible; ☰ folds it.
//  Phone: the bar is hidden; ☰ slides it in on top of the page and
//  tapping anything inside (or the dark area) closes it again.
// =============================================================

const isWideScreen = matchMedia('(min-width: 900px)');
const sidebarNotebooks = document.getElementById('sidebar-notebooks');
const sidebarRecent = document.getElementById('sidebar-recent');
const RECENT_COUNT = 8; // how many recent reactions are listed

function openMenu() {
  document.body.classList.add('menu-open');
}

function closeMenu() {
  document.body.classList.remove('menu-open');
}

document.getElementById('btn-menu').addEventListener('click', () => {
  if (isWideScreen.matches) {
    document.body.classList.toggle('sidebar-folded'); // computer: fold / unfold
  } else {
    openMenu();
  }
});
document.getElementById('btn-close-menu').addEventListener('click', closeMenu);
document.getElementById('sidebar-backdrop').addEventListener('click', closeMenu);

// On the phone, choosing anything in the bar closes it
document.getElementById('sidebar').addEventListener('click', (event) => {
  if (!isWideScreen.matches && event.target.closest('button')) closeMenu();
});

// Before leaving the editor: are there unsaved changes?
function canLeaveEditor() {
  return activeView !== 'view-editor' || !hasUnsavedChanges || confirm(t('editor.confirmLeave'));
}

// One row of the side bar lists
function sidebarItem(text, detail, active, onClick) {
  const button = create('button', 'sidebar-item' + (active ? ' active' : ''));
  button.type = 'button';
  button.append(create('span', 'sidebar-item-text', text));
  // detail: a text, or a list of texts and icons (e.g. [icon('users'), '12'])
  if (detail) {
    const detailBox = create('span', 'sidebar-item-detail');
    detailBox.append(...[].concat(detail));
    button.append(detailBox);
  }
  button.addEventListener('click', onClick);
  const item = create('li');
  item.append(button);
  return item;
}

// Draws the notebooks, the recent reactions, the account and the title.
function paintSidebar() {
  sidebarNotebooks.innerHTML = '';
  for (const notebook of notebooks) {
    const active = notebook.id === currentNotebookId && activeView === 'view-notebook';
    // Number of reactions, with small icons before it (icons.js):
    // globe = public (discover.js), people = shared (sharing.js)
    const detail = [];
    if (notebook.visibility === 'public') detail.push(icon('globe'));
    if (notebookRole(notebook.id)) detail.push(icon('users'));
    detail.push(String(notebookExperiments(notebook.id).length));
    sidebarNotebooks.append(sidebarItem(notebook.name, detail, active, () => {
      if (!canLeaveEditor()) return;
      setCurrentNotebook(notebook.id);
      showView('view-notebook');
    }));
  }

  // Most recently changed first
  const recent = [...experiments]
    .sort((a, b) => (b.modified || b.created || '').localeCompare(a.modified || a.created || ''))
    .slice(0, RECENT_COUNT);
  sidebarRecent.innerHTML = '';
  for (const exp of recent) {
    const active = activeView === 'view-editor' && current?.id === exp.id;
    sidebarRecent.append(sidebarItem(exp.title || t('card.untitled'), exp.code, active, () => {
      if (!canLeaveEditor()) return;
      openEditor(structuredClone(exp));
    }));
  }
  if (recent.length === 0) sidebarRecent.append(create('li', 'sidebar-empty muted', t('sidebar.noRecent')));

  paintInvitations(); // invitations to shared notebooks (sharing.js)
  paintSharedWithMe(); // single reactions shared with me (sharing.js)
  paintAccount();
  paintTopTitle();
}

// Account at the bottom: the first letter of the e-mail in a circle
function paintAccount() {
  const email = syncUser?.email; // (sync.js)
  document.getElementById('account-name').textContent = email ?? t('sidebar.noAccount');
  document.getElementById('account-avatar').textContent = email ? email[0].toUpperCase() : '?';
}

// Title in the top bar (mainly for the phone, where the side bar is hidden)
function paintTopTitle() {
  const titles = {
    'view-notebook': currentNotebook()?.name,
    'view-notebooks': t('menu.notebooks'),
    'view-search': t('menu.search'),
    'view-discover': t('menu.discover'),
    'view-editor': current?.code,
  };
  document.getElementById('top-title').textContent = titles[activeView] || 'ReacTrack';
}

document.getElementById('btn-sidebar-new-notebook').addEventListener('click', () => openNotebookDialog());
