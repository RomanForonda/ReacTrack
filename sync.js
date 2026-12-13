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
function loadSyncState() {
  const saved = JSON.parse(localStorage.getItem(SYNC_STATE_KEY) || '{}');
  return { synced: {}, deletions: [], fileDeletions: [], uploaded: [], lastPull: null, lastSync: null, ...saved };
}
let syncState = loadSyncState();

function saveSyncState() {
  localStorage.setItem(SYNC_STATE_KEY, JSON.stringify(syncState));
}

// --- Hooks used by app.js and notebooks.js ---

// Something was deleted on this device: the cloud must know it
function recordDeletion(kind, id) {
  syncState.deletions.push({ kind, id, date: new Date().toISOString() });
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
async function readFileAnywhere(attachment) {
  const local = await readFile(attachment.id);
  if (local || !syncUser) return local ?? null;
  const { data, error } = await syncClient.storage.from('files').download(filePath(attachment.id));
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
const filePath = (id) => `${syncUser.id}/${id}`;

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
    const changedHere = await pullChanges();
    await pushChanges();
    await pushFiles();
    syncState.lastSync = new Date().toISOString();
    syncError = '';
    saveSyncState();
    setSyncButton('ok');
    if (changedHere) repaintAfterSync();
  } catch (error) {
    syncError = error.message || String(error);
    setSyncButton('error');
  }
  paintSyncPanel();
}

// 1) PULL. Returns true if something changed on this device.
async function pullChanges() {
  const rows = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    let query = syncClient.from('items').select('*').order('updated_at').range(from, from + pageSize - 1);
    if (syncState.lastPull) query = query.gte('updated_at', syncState.lastPull);
    const { data, error } = await query;
    if (error) throw error;
    rows.push(...data);
    if (data.length < pageSize) break;
  }

  const firstTime = !syncState.lastPull;
  let changed = false;
  for (const row of rows) {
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
      if (position >= 0) list[position] = row.data;
      else list.push(row.data);
      changed = true;
    }
    syncState.synced[key] = row.modified;
  }
  // Next time, ask only for what changed from here on (rows come in time order)
  if (rows.length) syncState.lastPull = rows.at(-1).updated_at;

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

// 2) PUSH: new or changed items, and deletions
async function pushChanges() {
  const rows = [];
  for (const kind of ['notebook', 'experiment']) {
    for (const item of listOf(kind)) {
      if (!item.modified) item.modified = item.created || new Date().toISOString(); // older data
      if (syncState.synced[syncKey(kind, item.id)] === item.modified) continue;
      rows.push({ user_id: syncUser.id, kind, id: item.id, data: item, deleted: false, modified: item.modified });
    }
  }
  for (const deletion of syncState.deletions) {
    rows.push({ user_id: syncUser.id, kind: deletion.kind, id: deletion.id, data: null, deleted: true, modified: deletion.date });
  }
  if (rows.length === 0) return;

  // In groups of 200 so a big notebook does not make one huge request
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await syncClient.from('items').upsert(rows.slice(i, i + 200), { onConflict: 'user_id,kind,id' });
    if (error) throw error;
  }
  for (const row of rows) syncState.synced[syncKey(row.kind, row.id)] = row.modified;
  syncState.deletions = [];
  saveList(NOTEBOOKS_KEY, notebooks); // in case "modified" was added above
  saveList(EXPERIMENTS_KEY, experiments);
  saveSyncState();
}

// 3) FILES: upload the new ones, remove the deleted ones
async function pushFiles() {
  if (syncState.fileDeletions.length) {
    const { error } = await syncClient.storage.from('files').remove(syncState.fileDeletions.map(filePath));
    if (error) throw error;
    syncState.fileDeletions = [];
    saveSyncState();
  }
  for (const exp of experiments) {
    for (const attachment of exp.attachments ?? []) {
      if (syncState.uploaded.includes(attachment.id)) continue;
      const file = await readFile(attachment.id);
      if (!file) continue; // it is on another device: that one will upload it
      const { error } = await syncClient.storage.from('files')
        .upload(filePath(attachment.id), file, { upsert: true, contentType: attachment.type || undefined });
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
  syncState = { ...loadSyncState(), synced: {}, uploaded: [], lastPull: null, lastSync: null };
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
