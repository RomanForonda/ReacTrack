// =============================================================
//  ReacTrack · sync.js
//  SYNCHRONISATION between devices with an account (Supabase).
//
//  Idea:
//   - Each notebook and each experiment is one row of the "items" table
//     in Supabase: { user_id, kind, id, data, deleted, modified, updated_at }.
//   - Papers, photos and spectra go to the private storage "files",
//     in a folder per user: files/<user id>/<file id>.
//   - Synchronising = 1) PULL what changed in the cloud since last time,
//                     2) PUSH what changed on this device.
//   - If the same reaction was changed on two devices, the most recent
//     change ("modified") wins.
//   - The data is always ALSO kept on the device: the app works offline
//     and synchronises when there is connection again.
//   - Shared notebooks (sharing.js): each row keeps the id of its author
//     (user_id = item.ownerId). The rows of the notebooks I am in come
//     down too, and I only push what my role allows me to change.
//
//  The project address and its public key go in config.js.
//  How to create the Supabase project: README.md → "Cloud sync".
// =============================================================

const SYNC_STATE_KEY = 'reactrack-sync';
const SYNC_EVERY = 5 * 60 * 1000; // also every 5 minutes while the app is open

// The client is only created if config.js has been filled in
const syncClient = (SYNC_CONFIG.url && SYNC_CONFIG.anonKey && window.supabase)
  ? supabase.createClient(SYNC_CONFIG.url, SYNC_CONFIG.anonKey)
  : null;

let syncUser = null;     // signed-in user, or null
let syncRunning = null;  // promise of the synchronisation in progress
let syncError = '';

// What this device remembers about the synchronisation:
//  synced:        { 'experiment:<id>': modified date already in the cloud }
//  deletions:     [{ kind, id, date }] deleted here, still to tell the cloud
//  fileDeletions: [file id] to remove from the cloud storage
//  uploaded:      [file id] already in the cloud storage
//  lastPull:      server time of the last change received
//  lastSync:      when the last synchronisation finished
//  Shared notebooks (filled in by sharing.js):
//  roles:         { notebook id: 'owner' | 'member' | 'reader' }
//  people:        { user id: e-mail } of the people in my notebooks
//  members:       { notebook id: [{ user_id, email, role }] }
//  invitations:   invitations sent to me, not answered yet
//  openComments:  { reaction id: number of comments not resolved }
//  refused:       changes the cloud did not accept in the last sync (no permission)
//  sharedWithMe:  single reactions others shared with me: [{ share, exp }]
//  reportCounts:  { reaction id: { reproduced, partial, failed } }
function loadSyncState() {
  const saved = JSON.parse(localStorage.getItem(SYNC_STATE_KEY) || '{}');
  return {
    synced: {}, deletions: [], fileDeletions: [], uploaded: [], lastPull: null, lastSync: null,
    roles: {}, people: {}, members: {}, invitations: [], openComments: {}, refused: 0,
    sharedWithMe: [], reportCounts: {},
    ...saved,
  };
}
let syncState = loadSyncState();

function saveSyncState() {
  localStorage.setItem(SYNC_STATE_KEY, JSON.stringify(syncState));
}

// --- Hooks used by app.js and notebooks.js ---

// Something was deleted on this device: the cloud must know it.
// "item" is what was deleted: we keep its author and its notebook, so the
// other people of a shared notebook also hear about the deletion.
function recordDeletion(kind, id, item = {}) {
  syncState.deletions.push({
    kind, id, date: new Date().toISOString(),
    ownerId: item.ownerId, notebookId: item.notebookId,
  });
  saveSyncState();
}

// A paper / photo / spectrum was removed
function recordFileDeletion(id) {
  syncState.fileDeletions.push(id);
  syncState.uploaded = syncState.uploaded.filter(u => u !== id);
  saveSyncState();
}

// Data saved: synchronise in a few seconds (several saves in a row → only once)
let syncTimer;
function scheduleSync() {
  if (!syncUser) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(synchronise, 3000);
}

// Reads a saved file. If it is not on this device but it is in the cloud,
// downloads it and keeps a copy here. Returns null if it is nowhere.
// ownerId = author of the reaction (the file is in his/her folder).
async function readFileAnywhere(attachment, ownerId) {
  const local = await readFile(attachment.id);
  if (local || !syncUser) return local ?? null;
  const { data, error } = await syncClient.storage.from('files').download(filePath(attachment.id, ownerId));
  if (error || !data) return null;
  const file = new File([data], attachment.name, { type: attachment.type || data.type });
  await saveFile(attachment.id, file);
  if (!syncState.uploaded.includes(attachment.id)) {
    syncState.uploaded.push(attachment.id);
    saveSyncState();
  }
  return file;
}


// -------------------------------------------------------------
// SYNCHRONISATION
// -------------------------------------------------------------

const syncKey = (kind, id) => `${kind}:${id}`;
// Each file is in the folder of the author of its reaction (mine by default)
const filePath = (id, ownerId) => `${ownerId || syncUser.id}/${id}`;

// The list of each kind
function listOf(kind) {
  return kind === 'notebook' ? notebooks : experiments;
}

// Runs a synchronisation (if one is already running, waits for that one).
function synchronise() {
  if (!syncUser || !navigator.onLine) return Promise.resolve();
  if (!syncRunning) {
    syncRunning = runSync().finally(() => { syncRunning = null; });
  }
  return syncRunning;
}

async function runSync() {
  setSyncButton('syncing');
  try {
    syncState.refused = 0;
    const sharing = await fetchSharing(); // roles, invitations, comments (sharing.js)
    const changedHere = await pullChanges(sharing);
    await pushChanges();
    await pushFiles();
    syncState.lastSync = new Date().toISOString();
    syncError = '';
    saveSyncState();
    setSyncButton('ok');
    // The roles or the comments may have changed: always redraw the lists
    if (changedHere || sharing.changed || syncState.refused) repaintAfterSync();
  } catch (error) {
    syncError = error.message || String(error);
    setSyncButton('error');
  }
  paintSyncPanel();
}

// Reads ALL the rows of a query, 1000 at a time.
// makeQuery() must give a new query each time (a query cannot be reused).
async function fetchAllRows(makeQuery) {
  const rows = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await makeQuery().range(from, from + pageSize - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) break;
  }
  return rows;
}

// 1) PULL. Returns true if something changed on this device.
// sharing = { joined, lost }: notebooks I have just joined / left (sharing.js)
async function pullChanges(sharing) {
  // What changed in the cloud since last time (in time order)
  const rows = await fetchAllRows(() => {
    const query = syncClient.from('items').select('*').order('updated_at');
    return syncState.lastPull ? query.gte('updated_at', syncState.lastPull) : query;
  });
  const lastChange = rows.at(-1)?.updated_at;

  // Notebooks I have just joined: ALL their rows, also the old ones
  for (const notebookId of sharing.joined) {
    rows.push(...await fetchAllRows(() => syncClient.from('items').select('*')
      .eq('notebook_id', notebookId).order('updated_at')));
  }

  const firstTime = !syncState.lastPull;
  // Notebooks I am no longer in: out of this device (sharing.js)
  let changed = await forgetNotebooks(sharing.lost);

  for (const row of rows) {
    // Someone else's reaction that is not in one of my notebooks (a single
    // reaction shared with me): it is kept apart, in "Shared with me" (sharing.js)
    const notebookOfRow = row.kind === 'notebook' ? row.id : row.data?.notebookId;
    if (row.user_id !== syncUser.id && !notebookRole(notebookOfRow)) continue;

    const key = syncKey(row.kind, row.id);
    if (syncState.synced[key] === row.modified) continue; // we already have it
    const list = listOf(row.kind);
    const position = list.findIndex(item => item.id === row.id);
    const local = list[position];
    // A more recent change on this device wins (it is pushed afterwards)
    if (local && (local.modified || '') > (row.modified || '')) continue;

    if (row.deleted) {
      if (local) {
        list.splice(position, 1);
        if (row.kind === 'experiment') {
          for (const a of local.attachments ?? []) deleteFile(a.id).catch(() => {});
        }
        changed = true;
      }
    } else {
      // ownerId: who created it (in shared notebooks, other people too)
      const item = { ...row.data, ownerId: row.user_id };
      if (position >= 0) list[position] = item;
      else list.push(item);
      changed = true;
    }
    syncState.synced[key] = row.modified;
  }
  // Next time, ask only for what changed from here on
  if (lastChange) syncState.lastPull = lastChange;

  // Reactions that left a shared notebook (moved to a private one) (sharing.js)
  if (await forgetMovedAway()) changed = true;

  // First time on a new device: the empty "My notebook" created at start-up
  // is not needed if the cloud already brought notebooks.
  if (firstTime && rows.some(r => r.kind === 'notebook' && !r.deleted)) {
    notebooks = notebooks.filter(n => syncState.synced[syncKey('notebook', n.id)]
      || notebookExperiments(n.id).length > 0 || n.name !== t('notebook.defaultName'));
    changed = true;
  }

  if (changed) {
    // Save without calling scheduleSync again
    saveList(NOTEBOOKS_KEY, notebooks);
    saveList(EXPERIMENTS_KEY, experiments);
    prepareNotebooks();
  }
  saveSyncState();
  return changed;
}

// 2) PUSH: new or changed items, and deletions.
// First the notebooks and then the reactions: the cloud checks that each
// reaction goes into a notebook where its author may write.
async function pushChanges() {
  for (const kind of ['notebook', 'experiment']) {
    const rows = [];
    for (const item of listOf(kind)) {
      if (!item.modified) item.modified = item.created || new Date().toISOString(); // older data
      if (syncState.synced[syncKey(kind, item.id)] === item.modified) continue;
      // Someone else's reaction that I may not change: it is not pushed (sharing.js)
      if (kind === 'notebook' ? !canEditNotebook(item) : !canEdit(item)) continue;
      if (!item.ownerId) item.ownerId = syncUser.id; // created by me
      // and my e-mail, so the group still sees who wrote it if I leave the notebook
      if (item.ownerId === syncUser.id && !item.ownerEmail) item.ownerEmail = syncUser.email;
      rows.push({ user_id: item.ownerId, kind, id: item.id, data: item, deleted: false, modified: item.modified });
    }
    for (const deletion of syncState.deletions.filter(d => d.kind === kind)) {
      rows.push({
        user_id: deletion.ownerId || syncUser.id, kind, id: deletion.id,
        // the notebook stays written down, so the rest of the group hears about it
        data: deletion.notebookId ? { notebookId: deletion.notebookId } : null,
        deleted: true, modified: deletion.date,
      });
    }
    await upsertRows(rows);
  }
  syncState.deletions = [];
  saveList(NOTEBOOKS_KEY, notebooks); // in case "modified" or "ownerId" were added above
  saveList(EXPERIMENTS_KEY, experiments);
  saveSyncState();
}

// Sends rows in groups of 200 (so a big notebook does not make one huge request).
// If the cloud refuses a group for lack of permission (e.g. my role has just
// changed to "reader"), they are sent one by one and the refused ones are
// skipped, so one bad row does not block all the synchronisation.
async function upsertRows(rows) {
  const send = (group) => syncClient.from('items').upsert(group, { onConflict: 'user_id,kind,id' });
  const markSent = (group) => {
    for (const row of group) syncState.synced[syncKey(row.kind, row.id)] = row.modified;
  };
  for (let i = 0; i < rows.length; i += 200) {
    const group = rows.slice(i, i + 200);
    const { error } = await send(group);
    if (!error) {
      markSent(group);
      continue;
    }
    if (error.code !== '42501') throw error; // 42501 = "no permission"
    for (const row of group) {
      const { error: rowError } = await send([row]);
      if (rowError && rowError.code !== '42501') throw rowError;
      markSent([row]); // also the refused one: it is not tried again
      if (rowError) {
        syncState.refused++;
        await restoreFromCloud(row);
      }
    }
  }
}

// A refused change: this device takes back the version of the cloud, so it
// shows the same as the rest of the group. (If the cloud has none, e.g. a new
// reaction in a notebook where I am now a reader, it stays only on this device.)
async function restoreFromCloud(row) {
  const { data, error } = await syncClient.from('items').select('*')
    .eq('user_id', row.user_id).eq('kind', row.kind).eq('id', row.id);
  if (error || !data?.length || data[0].deleted) return;
  const list = listOf(row.kind);
  const position = list.findIndex(item => item.id === row.id);
  const item = { ...data[0].data, ownerId: data[0].user_id };
  if (position >= 0) list[position] = item;
  else list.push(item);
  syncState.synced[syncKey(row.kind, row.id)] = data[0].modified;
}

// 3) FILES: upload the new ones, remove the deleted ones
async function pushFiles() {
  if (syncState.fileDeletions.length) {
    const { error } = await syncClient.storage.from('files').remove(syncState.fileDeletions.map(id => filePath(id)));
    if (error) throw error;
    syncState.fileDeletions = [];
    saveSyncState();
  }
  for (const exp of experiments) {
    if (!canEdit(exp)) continue; // someone else's reaction: its author uploads its files
    for (const attachment of exp.attachments ?? []) {
      if (syncState.uploaded.includes(attachment.id)) continue;
      const file = await readFile(attachment.id);
      if (!file) continue; // it is on another device: that one will upload it
      // In the folder of the author of the reaction
      const { error } = await syncClient.storage.from('files')
        .upload(filePath(attachment.id, exp.ownerId), file, { upsert: true, contentType: attachment.type || undefined });
      if (error) throw error;
      syncState.uploaded.push(attachment.id);
      saveSyncState(); // after each file: if the connection drops, nothing is uploaded twice
    }
  }
}

// After receiving changes: redraw the list on screen (not the editor,
// so what is being typed is not lost)
function repaintAfterSync() {
  if (activeView !== 'view-editor') paintView(activeView);
  paintSidebar(); // (sidebar.js)
}


// -------------------------------------------------------------
// BUTTON IN THE HEADER AND PANEL IN THE SETTINGS
// -------------------------------------------------------------

const syncButton = document.getElementById('btn-sync');
const syncPanel = document.getElementById('sync-panel');

// state: 'off' (no account), 'syncing', 'ok', 'error'
function setSyncButton(state) {
  syncButton.dataset.state = state;
  syncButton.title = t('sync.state.' + state, { error: syncError });
}

syncButton.addEventListener('click', () => {
  if (syncUser) synchronise();
  else document.getElementById('settings-dialog').showModal();
});

// Small helper for the panel buttons
function syncPanelButton(textKey, action, className = '') {
  const button = create('button', className, t(textKey));
  button.type = 'button';
  button.addEventListener('click', action);
  return button;
}

function paintSyncPanel() {
  paintAccount(); // name in the side bar (sidebar.js)
  paintProfilePanel(); // public profile, under the account (discover.js)
  syncPanel.innerHTML = '';

  if (!syncClient) { // config.js not filled in
    syncPanel.append(create('p', 'muted', t('sync.notConfigured')));
    return;
  }

  if (syncUser) {
    const last = syncState.lastSync ? formatDateTime(syncState.lastSync) : t('sync.never');
    syncPanel.append(
      create('p', '', t('sync.signedInAs', { email: syncUser.email })),
      create('p', 'muted', t('sync.lastSync', { date: last })),
    );
    if (syncError) syncPanel.append(create('p', 'error-text', t('sync.state.error', { error: syncError })));
    if (syncState.refused) syncPanel.append(create('p', 'error-text', t('share.refused', { count: syncState.refused })));
    const buttons = create('div', 'dialog-buttons');
    buttons.append(
      syncPanelButton('sync.now', () => synchronise(), 'btn-primary'),
      syncPanelButton('sync.signOut', signOut),
    );
    syncPanel.append(buttons);
    return;
  }

  // Not signed in: e-mail and password
  const email = create('input');
  email.type = 'email';
  email.autocomplete = 'email';
  email.placeholder = t('sync.email');
  const password = create('input');
  password.type = 'password';
  password.autocomplete = 'current-password';
  password.placeholder = t('sync.password');
  const message = create('p', 'muted', t('sync.explanation'));

  const run = async (action) => {
    message.textContent = '…';
    try {
      message.textContent = await action(email.value.trim(), password.value);
    } catch (error) {
      message.textContent = error.message || String(error);
    }
  };

  const buttons = create('div', 'dialog-buttons');
  buttons.append(
    syncPanelButton('sync.signIn', () => run(signIn), 'btn-primary'),
    syncPanelButton('sync.createAccount', () => run(createAccount)),
  );
  syncPanel.append(email, password, buttons, message);
}

async function signIn(email, password) {
  const { error } = await syncClient.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return ''; // onAuthStateChange repaints the panel
}

async function createAccount(email, password) {
  if (password.length < 8) return t('sync.passwordShort');
  const { data, error } = await syncClient.auth.signUp({
    email, password,
    // the confirmation e-mail brings the user back to this same page
    options: { emailRedirectTo: location.href.split('#')[0] },
  });
  if (error) throw error;
  return data.session ? '' : t('sync.checkEmail', { email });
}

async function signOut() {
  if (!confirm(t('sync.confirmSignOut'))) return;
  await syncClient.auth.signOut();
  // The data stays on this device. If the user signs in again, everything
  // is compared again with the cloud (nothing is lost or duplicated).
  // (The roles are kept: someone else's reactions stay read only on this device.)
  syncState = {
    ...loadSyncState(), synced: {}, uploaded: [], lastPull: null, lastSync: null,
    invitations: [], openComments: {}, sharedWithMe: [], reportCounts: {},
  };
  paintSidebar(); // without the invitations (sidebar.js)
  saveSyncState();
}

// Start-up (called from app.js once the data is loaded):
// is there a session already? And listen for sign-in / sign-out.
function startSync() {
  paintSyncPanel();
  if (!syncClient) return;
  syncClient.auth.onAuthStateChange((event, session) => {
    const before = syncUser?.id;
    syncUser = session?.user ?? null;
    setSyncButton(syncUser ? 'ok' : 'off');
    paintSyncPanel();
    if (syncUser && syncUser.id !== before) synchronise();
  });
  window.addEventListener('online', synchronise);
  setInterval(synchronise, SYNC_EVERY);
}
