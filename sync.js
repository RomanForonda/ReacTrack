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
const PULL_MARGIN = 5 * 60 * 1000; // the pull asks again for the last 5 minutes (see pullChanges)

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
  // readSaved (storage.js): if the saved text is damaged, start from zero
  // instead of not opening (the next synchronisation fills it in again)
  const saved = readSaved(SYNC_STATE_KEY, {});
  return {
    synced: {}, deletions: [], fileDeletions: [], uploaded: [], lastPull: null, lastSync: null,
    roles: {}, people: {}, members: {}, invitations: [], openComments: {}, refused: 0,
    sharedWithMe: [], reportCounts: {},
    ...saved,
  };
}
let syncState = loadSyncState();

function saveSyncState() {
  writeSaved(SYNC_STATE_KEY, syncState); // (storage.js) warns if the browser is full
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

// A paper / photo / spectrum was removed.
// ownerId = author of the reaction: the file is in his/her folder of the cloud.
function recordFileDeletion(id, ownerId) {
  syncState.fileDeletions.push({ id, ownerId });
  syncState.uploaded = syncState.uploaded.filter(u => u !== id);
  saveSyncState();
}

// Data saved: synchronise in a few seconds (several saves in a row → only once)
let syncTimer;
let syncAgain = false; // something was saved while a synchronisation was running
function scheduleSync() {
  if (!syncUser) return;
  if (syncRunning) syncAgain = true; // that one may have missed it: one more at the end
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

// The three kinds of thing that travel to the cloud, and where each one
// lives on this device. A bottle of the inventory (v0.19) belongs to the
// account; if it carries a notebookId it is the inventory of that group,
// and everybody in the notebook sees it (v0.20, inventory.js).
const SYNC_KINDS = ['notebook', 'experiment', 'inventory'];

function listOf(kind) {
  if (kind === 'notebook') return notebooks;
  if (kind === 'inventory') return inventory; // (inventory.js)
  return experiments;
}

// Where each kind is saved on this device (storage.js)
const KEY_OF_KIND = {
  notebook: NOTEBOOKS_KEY, experiment: EXPERIMENTS_KEY, inventory: INVENTORY_KEY,
};

// Runs a synchronisation (if one is already running, waits for that one).
function synchronise() {
  if (!syncUser || !navigator.onLine) return Promise.resolve();
  if (!syncRunning) {
    syncAgain = false;
    syncRunning = runSync().finally(() => {
      syncRunning = null;
      if (syncAgain) scheduleSync(); // a save arrived half-way: send it too
    });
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
    if (conflictsFound) { // copies "(conflict)" made in pullChanges: tell the person
      const count = conflictsFound;
      conflictsFound = 0;
      setTimeout(() => alert(t('sync.conflicts', { count })), 0);
    }
  } catch (error) {
    if (isConnectionError(error)) {
      // Only the connection failed (very common on the phone when the app
      // comes back from the background): not a real error. Grey cloud, and
      // try again by itself in a few seconds.
      syncError = '';
      setSyncButton('offline');
      clearTimeout(retryTimer);
      retryTimer = setTimeout(synchronise, RETRY_AFTER);
    } else {
      syncError = friendlyError(error); // (sharing.js: limits explained in words)
      setSyncButton('error');
    }
  }
  paintSyncPanel();
}

// Did the synchronisation fail only because there was no connection?
// (Each browser says it differently: "Failed to fetch", "Load failed"…)
const RETRY_AFTER = 15 * 1000; // try again after 15 seconds
let retryTimer;
function isConnectionError(error) {
  const text = error?.message || String(error);
  return !navigator.onLine
    || /failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(text);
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
  // What changed in the cloud since last time (in time order).
  // With 5 minutes of margin: a big batch of another device that was still
  // being written can appear with an earlier time. What we already have is
  // skipped below (synced), so the margin costs very little.
  const since = syncState.lastPull
    ? new Date(new Date(syncState.lastPull).getTime() - PULL_MARGIN).toISOString()
    : null;
  const rows = await fetchAllRows(() => {
    const query = syncClient.from('items').select('*').order('updated_at');
    return since ? query.gte('updated_at', since) : query;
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

    // I deleted it on this device and the cloud does not know it yet:
    // my deletion wins, unless someone changed it AFTER I deleted it.
    const pending = syncState.deletions.find(d => d.kind === row.kind && d.id === row.id);
    if (pending) {
      if (row.deleted || (row.modified || '') <= pending.date) continue;
      syncState.deletions = syncState.deletions.filter(d => d !== pending); // it comes back
    }

    const list = listOf(row.kind);
    const position = list.findIndex(item => item.id === row.id);
    const local = list[position];
    // Changed HERE since the last synchronisation? (not sent yet)
    const changedHere = local && syncState.synced[key] !== undefined && local.modified !== syncState.synced[key];

    if (changedHere) {
      // Changed here AND in the cloud (another device, or the owner of the notebook).
      // We do not trust the clocks of the devices to choose: nothing is lost.
      if (row.deleted) continue; // deleted there, but changed here: it stays (pushed afterwards)
      if (row.kind === 'experiment') keepConflictCopy(local, row.data);
      // (a notebook only has name/prefix/description: the most recent one wins)
      else if ((local.modified || '') > (row.modified || '')) continue;
    } else if (!local || syncState.synced[key] === undefined) {
      // First time this device sees it (e.g. it came from a backup):
      // the most recent version wins
      if (local && (local.modified || '') > (row.modified || '')) continue;
    }
    // Otherwise only the cloud changed: its version is taken, whatever its time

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
    saveList(INVENTORY_KEY, inventory); // (inventory.js)
    prepareNotebooks();
  }
  saveSyncState();
  return changed;
}

// A reaction changed here AND in the cloud since the last synchronisation:
// the cloud version stays in its place, and MY version is kept as a new
// reaction "(conflict)" next to it, so the person compares them and deletes
// the one that is not needed. Nothing is lost, whatever the clocks say.
let conflictsFound = 0;
function keepConflictCopy(local, cloudData) {
  const now = new Date().toISOString();
  const copy = structuredClone(local);
  delete copy.ownerId;    // the copy is mine
  delete copy.ownerEmail;
  delete copy.closed;     // so it can be edited
  if (!canCreateIn(copy.notebookId)) {
    copy.notebookId = (notebooks.find(n => canCreateIn(n.id)) ?? notebooks[0])?.id;
  }
  // Files: the ones the cloud version also has stay with it; the copy keeps
  // only those added here (each file belongs to one reaction only).
  const cloudFiles = new Set((cloudData?.attachments ?? []).map(a => a.id));
  copy.attachments = (local.attachments ?? []).filter(a => !cloudFiles.has(a.id));
  // and a file removed here but still used by the cloud version is NOT deleted
  syncState.fileDeletions = syncState.fileDeletions.filter(d => !cloudFiles.has(d.id ?? d));
  Object.assign(copy, {
    id: newId(),
    code: nextCode(findNotebook(copy.notebookId) ?? currentNotebook()),
    title: `${local.title || ''} (${t('sync.conflictTag')})`,
    notes: t('sync.conflictNote', { code: local.code }) + (local.notes ? '\n\n' + local.notes : ''),
    created: now,
    modified: now,
  });
  experiments.push(copy);
  conflictsFound++;
}

// 2) PUSH: new or changed items, and deletions.
// First the notebooks and then the reactions: the cloud checks that each
// reaction goes into a notebook where its author may write.
async function pushChanges() {
  // The deletions sent now. A deletion made WHILE this is running stays in the
  // list for the next time (before, it was thrown away without being sent).
  const sent = [...syncState.deletions];
  for (const kind of SYNC_KINDS) {
    const rows = [];
    for (const item of listOf(kind)) {
      if (!item.modified) item.modified = item.created || new Date().toISOString(); // older data
      if (syncState.synced[syncKey(kind, item.id)] === item.modified) continue;
      // Someone else's reaction that I may not change: it is not pushed
      // (sharing.js). A bottle of the inventory is mine, or of a group:
      // in a group everybody but the reader writes it (inventory.js).
      const mayPush = kind === 'notebook' ? canEditNotebook(item)
        : kind === 'inventory' ? canEditInventoryItem(item)
        : canEdit(item);
      if (!mayPush) continue;
      if (!item.ownerId) item.ownerId = syncUser.id; // created by me
      // and my e-mail, so the group still sees who wrote it if I leave the notebook
      if (item.ownerId === syncUser.id && !item.ownerEmail) item.ownerEmail = syncUser.email;
      rows.push({ user_id: item.ownerId, kind, id: item.id, data: item, deleted: false, modified: item.modified });
    }
    for (const deletion of sent.filter(d => d.kind === kind)) {
      // It exists again on this device (e.g. restored from a backup): the item
      // wins. (The same row twice in one request is refused by the cloud.)
      if (listOf(kind).some(item => item.id === deletion.id)) continue;
      rows.push({
        user_id: deletion.ownerId || syncUser.id, kind, id: deletion.id,
        // the notebook stays written down, so the rest of the group hears about it
        data: deletion.notebookId ? { notebookId: deletion.notebookId } : null,
        deleted: true, modified: deletion.date,
      });
    }
    await upsertRows(rows);
  }
  syncState.deletions = syncState.deletions.filter(d => !sent.includes(d));
  // in case "modified" or "ownerId" were added above
  for (const kind of SYNC_KINDS) saveList(KEY_OF_KIND[kind], listOf(kind));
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
    const sent = [...syncState.fileDeletions];
    // (up to v0.13 only the id was written down: then it is in my folder)
    const paths = sent.map(d => typeof d === 'string' ? filePath(d) : filePath(d.id, d.ownerId));
    const { error } = await syncClient.storage.from('files').remove(paths);
    if (error) throw error;
    syncState.fileDeletions = syncState.fileDeletions.filter(d => !sent.includes(d));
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

// state: 'off' (no account), 'syncing', 'ok', 'offline' (no connection), 'error'
function setSyncButton(state) {
  syncButton.dataset.state = state;
  syncButton.title = t('sync.state.' + state, { error: syncError });
}

syncButton.addEventListener('click', () => {
  if (!syncUser) {
    document.getElementById('settings-dialog').showModal();
    return;
  }
  // Red cloud: on the phone there is no "mouse over" to read the error,
  // so tapping it shows what went wrong (and then it tries again)
  if (syncButton.dataset.state === 'error' && syncError) {
    alert(t('sync.state.error', { error: syncError }));
  }
  synchronise();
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
  paintAccountPanel(); // "Delete my account", only with an account (account.js)
  paintBlockedList(); // (v0.22) people blocked in Discover (moderation.js)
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
    } finally {
      resetCaptcha(); // (captcha.js) each attempt needs a new ticket
    }
  };

  const buttons = create('div', 'dialog-buttons');
  buttons.append(
    syncPanelButton('sync.signIn', () => run(signIn), 'btn-primary'),
    syncPanelButton('sync.createAccount', () => run(createAccount)),
  );
  // (v0.22) The check against robots (captcha.js; only if it is switched on)
  const captchaBox = create('div', 'captcha-box');
  captchaBox.hidden = true;
  // (v0.22) Creating an account = accepting the privacy policy (privacy.html)
  const policy = create('p', 'muted small');
  const link = create('a', '', t('privacy.policyLink'));
  link.href = 'privacy.html?lang=' + language;
  link.target = '_blank';
  link.rel = 'noopener';
  policy.append(t('privacy.acceptBefore'), link, t('privacy.acceptAfter'));
  syncPanel.append(email, password, captchaBox, buttons, message, policy);
  showCaptcha(captchaBox);
}

async function signIn(email, password) {
  const { error } = await syncClient.auth.signInWithPassword({
    email, password, options: captchaOptions(), // (captcha.js)
  });
  if (error) throw error;
  return ''; // onAuthStateChange repaints the panel
}

async function createAccount(email, password) {
  if (password.length < 8) return t('sync.passwordShort');
  const { data, error } = await syncClient.auth.signUp({
    email, password,
    options: {
      // the confirmation e-mail brings the user back to this same page
      emailRedirectTo: location.href.split('#')[0],
      ...captchaOptions(), // (captcha.js) the "I am a person" ticket, if it is on
    },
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
  // Coming back to the app (phone: from another app or the lock screen):
  // synchronise straight away, without waiting for the 5 minutes
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') synchronise();
  });
}
