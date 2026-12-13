// =============================================================
//  ReacTrack · sharing.js
//  SHARED NOTEBOOKS: roles, invitations and comments.
//
//  Each notebook can be shared with other people of the group. Roles:
//    owner  = sees and edits everything, and decides who is in
//    member = sees everything, creates reactions, edits only his/her own
//    reader = only sees
//  Everybody in the notebook can write COMMENTS on any reaction
//  (e.g. "the mmol of the base look wrong"), and the author fixes it.
//
//  The real protection is in the cloud (supabase-sharing.sql): even if
//  someone changed this file, Supabase would refuse what their role
//  does not allow. Here we only adapt the screen to the role.
//
//  Each notebook and reaction knows its author: item.ownerId (user id).
//  syncState (sync.js) keeps the roles, the people and the invitations.
// =============================================================


// -------------------------------------------------------------
// 1. PERMISSIONS (used by app.js, notebooks.js, sync.js…)
// -------------------------------------------------------------

// My role in a notebook: 'owner', 'member', 'reader', or null if it is not shared
function notebookRole(notebookId) {
  return syncState.roles[notebookId] ?? null;
}

// Was this notebook / reaction created by me? (Without an account, everything is mine.)
function isMine(item) {
  return !item.ownerId || !syncUser || item.ownerId === syncUser.id;
}

// May I change this reaction?
function canEdit(exp) {
  const role = notebookRole(exp.notebookId);
  if (role === 'owner') return true;
  if (role === 'reader') return false;
  return isMine(exp); // member, or a notebook that is not shared
}

// May I create reactions in this notebook?
function canCreateIn(notebookId) {
  return notebookRole(notebookId) !== 'reader';
}

// May I rename / delete this notebook?
function canEditNotebook(notebook) {
  const role = notebookRole(notebook.id);
  return role ? role === 'owner' : isMine(notebook);
}

// Author of a reaction to show on screen ("" if the notebook is not shared)
function authorLabel(exp) {
  if (!notebookRole(exp.notebookId)) return '';
  if (isMine(exp)) return t('share.you');
  return syncState.people[exp.ownerId] || '?';
}


// -------------------------------------------------------------
// 2. DURING EACH SYNCHRONISATION (called by sync.js)
// -------------------------------------------------------------

// Does an error say that the sharing tables do not exist yet?
// (supabase-sharing.sql was not run.)
function isMissingTable(error) {
  return error && (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202');
}

// Downloads my roles, the people of my notebooks, my invitations and the
// number of open comments of each reaction.
// Returns { joined, lost, changed }: notebooks I have just joined / left.
async function fetchSharing() {
  const nothing = { joined: [], lost: [], changed: false };

  const { data: memberRows, error } = await syncClient.from('members').select('notebook_id, user_id, email, role');
  if (isMissingTable(error)) {
    syncState.sharingReady = false; // the cloud does not have sharing yet
    return nothing;
  }
  if (error) throw error;
  syncState.sharingReady = true;

  const roles = {};
  const people = {};
  const members = {};
  for (const row of memberRows) {
    people[row.user_id] = row.email;
    (members[row.notebook_id] ??= []).push(row); // ??= : create the list if it is not there
    if (row.user_id === syncUser.id) roles[row.notebook_id] = row.role;
  }
  const before = syncState.roles;
  const joined = Object.keys(roles).filter(id => !before[id]);
  const lost = Object.keys(before).filter(id => !roles[id]);

  const { data: invitations, error: invitationError } = await syncClient.from('invitations')
    .select('*').eq('email', (syncUser.email || '').toLowerCase());
  if (invitationError) throw invitationError;

  // Comments not resolved yet, per reaction (to show 💬 on the cards)
  const openComments = {};
  if (Object.keys(roles).length) {
    const rows = await fetchAllRows(() => syncClient.from('comments')
      .select('experiment_id').eq('resolved', false).order('created_at'));
    for (const row of rows) openComments[row.experiment_id] = (openComments[row.experiment_id] || 0) + 1;
  }

  const changed = JSON.stringify([before, syncState.people, syncState.invitations, syncState.openComments])
    !== JSON.stringify([roles, people, invitations, openComments]);
  Object.assign(syncState, { roles, people, members, invitations, openComments });
  saveSyncState();
  return { joined, lost, changed };
}

// Removes a notebook or a reaction from THIS device only (the cloud keeps it).
function forgetItem(kind, item) {
  if (kind === 'notebook') {
    notebooks = notebooks.filter(n => n !== item);
  } else {
    experiments = experiments.filter(e => e !== item);
    for (const a of item.attachments ?? []) deleteFile(a.id).catch(() => {});
  }
  delete syncState.synced[syncKey(kind, item.id)];
}

// Notebooks I am no longer in (I left or was removed): out of this device,
// with all their reactions. My own notebooks are never removed here.
function forgetNotebooks(notebookIds) {
  let changed = false;
  for (const id of notebookIds) {
    const notebook = findNotebook(id);
    if (notebook && isMine(notebook)) continue;
    for (const exp of notebookExperiments(id)) forgetItem('experiment', exp);
    if (notebook) forgetItem('notebook', notebook);
    changed = true;
  }
  return changed;
}

// Someone else's reactions that are no longer in my shared notebooks
// (e.g. their author moved them to a private notebook): out of this device.
async function forgetMovedAway() {
  const shared = Object.keys(syncState.roles);
  if (shared.length === 0) return false;
  const rows = await fetchAllRows(() => syncClient.from('items')
    .select('kind, id').in('notebook_id', shared).eq('deleted', false).order('id'));
  const inTheCloud = new Set(rows.map(row => syncKey(row.kind, row.id)));

  let changed = false;
  for (const exp of [...experiments]) {
    const key = syncKey('experiment', exp.id);
    if (!shared.includes(exp.notebookId) || isMine(exp)) continue;
    if (inTheCloud.has(key) || syncState.synced[key] !== exp.modified) continue;
    forgetItem('experiment', exp);
    changed = true;
  }
  return changed;
}


// -------------------------------------------------------------
// 3. WINDOW "SHARE NOTEBOOK"
// -------------------------------------------------------------

const shareDialog = document.getElementById('share-dialog');
const shareStatus = document.getElementById('share-status');
const memberList = document.getElementById('member-list');
const inviteEmail = document.getElementById('invite-email');
let sharingNotebook = null; // the notebook shown in the window

// Message under the list (errors, "invitation sent"…)
function setShareStatus(text, isError = false) {
  shareStatus.textContent = text;
  shareStatus.className = isError ? 'error-text' : 'muted';
}

// Why sharing is not possible right now ('' if it is possible)
function sharingProblem() {
  if (!syncClient || !syncUser) return t('share.needAccount');
  if (syncState.sharingReady === false) return t('share.notInstalled');
  if (!navigator.onLine) return t('share.offline');
  return '';
}

async function openShareDialog(notebook) {
  sharingNotebook = notebook;
  document.getElementById('share-title').textContent = t('share.title', { name: notebook.name });
  memberList.innerHTML = '';
  inviteEmail.value = '';
  setShareStatus('');
  shareDialog.showModal();

  const problem = sharingProblem();
  document.getElementById('share-content').hidden = Boolean(problem);
  if (problem) {
    setShareStatus(problem, true);
    return;
  }
  await paintShareDialog();
}

// Draws the people of the notebook and the pending invitations (fresh from the cloud)
async function paintShareDialog() {
  const notebook = sharingNotebook;
  const role = notebookRole(notebook.id);
  const iAmOwner = canEditNotebook(notebook);
  document.getElementById('share-invite').hidden = !iAmOwner;
  document.getElementById('btn-leave-notebook').hidden = !role || role === 'owner';

  let members = [];
  let invitations = [];
  try {
    if (role) {
      const answer = await syncClient.from('members').select('*').eq('notebook_id', notebook.id).order('created_at');
      if (answer.error) throw answer.error;
      members = answer.data;
    }
    if (role === 'owner') {
      const answer = await syncClient.from('invitations').select('*').eq('notebook_id', notebook.id).order('created_at');
      if (answer.error) throw answer.error;
      invitations = answer.data;
    }
  } catch (error) {
    setShareStatus(error.message, true);
    return;
  }

  memberList.innerHTML = '';
  if (members.length === 0) {
    memberList.append(create('li', 'muted', t('share.notShared')));
  }
  for (const member of members) {
    const row = create('li', 'member');
    const isMe = member.user_id === syncUser.id;
    row.append(create('span', 'member-email', member.email + (isMe ? ` (${t('share.you')})` : '')));

    if (role === 'owner' && member.role !== 'owner') {
      // The owner can change the role…
      const select = create('select', 'member-role');
      for (const option of ['member', 'reader']) select.append(new Option(t('role.' + option), option));
      select.value = member.role;
      select.addEventListener('change', () => changeRole(member, select.value));
      // …and remove the person
      const remove = create('button', 'btn-remove', '✕');
      remove.type = 'button';
      remove.title = t('share.remove');
      remove.addEventListener('click', () => removeMember(member));
      row.append(select, remove);
    } else {
      row.append(create('span', 'member-role muted', t('role.' + member.role)));
    }
    memberList.append(row);
  }
  for (const invitation of invitations) {
    const row = create('li', 'member pending');
    row.append(
      create('span', 'member-email', invitation.email),
      create('span', 'member-role muted', `${t('role.' + invitation.role)} · ${t('share.pending')}`),
    );
    const cancel = create('button', 'btn-remove', '✕');
    cancel.type = 'button';
    cancel.title = t('share.cancelInvite');
    cancel.addEventListener('click', () => cancelInvitation(invitation));
    row.append(cancel);
    memberList.append(row);
  }
}

// Owner: invite someone by e-mail
async function invite() {
  const notebook = sharingNotebook;
  const email = inviteEmail.value.trim().toLowerCase();
  const role = document.getElementById('invite-role').value;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    setShareStatus(t('share.badEmail'), true);
    return;
  }
  if (email === (syncUser.email || '').toLowerCase()) {
    setShareStatus(t('share.notYourself'), true);
    return;
  }
  if ((syncState.members[notebook.id] ?? []).some(m => (m.email || '').toLowerCase() === email)) {
    setShareStatus(t('share.alreadyIn', { email }), true);
    return;
  }
  setShareStatus('…');
  try {
    // The first time: the notebook must be in the cloud, and I become its owner
    if (!notebookRole(notebook.id)) {
      await synchronise();
      const { error } = await syncClient.rpc('share_notebook', { nb: notebook.id });
      if (error) throw error;
      syncState.roles[notebook.id] = 'owner';
      syncState.members[notebook.id] = [{ notebook_id: notebook.id, user_id: syncUser.id, email: syncUser.email, role: 'owner' }];
      saveSyncState();
    }
    const { error } = await syncClient.from('invitations')
      .insert({ notebook_id: notebook.id, email, role, notebook_name: notebook.name });
    if (error?.code === '23505') throw new Error(t('share.alreadyInvited', { email })); // 23505 = already there
    if (error) throw error;
    inviteEmail.value = '';
    await paintShareDialog();
    setShareStatus(t('share.invited', { email }));
    repaintAfterSync(); // "Shared" on the cards and in the side bar (sync.js)
  } catch (error) {
    setShareStatus(error.message, true);
  }
}

async function changeRole(member, role) {
  const { error } = await syncClient.from('members').update({ role })
    .eq('notebook_id', member.notebook_id).eq('user_id', member.user_id);
  if (error) setShareStatus(error.message, true);
  await paintShareDialog();
}

async function removeMember(member) {
  if (!confirm(t('share.confirmRemove', { email: member.email }))) return;
  const { error } = await syncClient.from('members').delete()
    .eq('notebook_id', member.notebook_id).eq('user_id', member.user_id);
  if (error) setShareStatus(error.message, true);
  await paintShareDialog();
  synchronise(); // updates the list of people
}

async function cancelInvitation(invitation) {
  const { error } = await syncClient.from('invitations').delete()
    .eq('notebook_id', invitation.notebook_id).eq('email', invitation.email);
  if (error) setShareStatus(error.message, true);
  await paintShareDialog();
}

// Member or reader: leave the notebook. It disappears from this device.
async function leaveNotebook() {
  const notebook = sharingNotebook;
  if (!confirm(t('share.confirmLeave', { name: notebook.name }))) return;
  const { error } = await syncClient.from('members').delete()
    .eq('notebook_id', notebook.id).eq('user_id', syncUser.id);
  if (error) {
    setShareStatus(error.message, true);
    return;
  }
  forgetNotebooks([notebook.id]);
  delete syncState.roles[notebook.id];
  saveSyncState();
  saveList(NOTEBOOKS_KEY, notebooks);
  saveList(EXPERIMENTS_KEY, experiments);
  shareDialog.close();
  prepareNotebooks();
  showView('view-notebooks');
}

document.getElementById('btn-invite').addEventListener('click', invite);
inviteEmail.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') invite();
});
document.getElementById('btn-leave-notebook').addEventListener('click', leaveNotebook);
document.getElementById('btn-close-share').addEventListener('click', () => shareDialog.close());
document.getElementById('btn-share-notebook').addEventListener('click', () => openShareDialog(currentNotebook()));

// Line under the name of the notebook: "👥 Shared · 3 people · your role: member"
// and the buttons of the notebook view according to the role.
function paintNotebookSharing(notebook) {
  const role = notebookRole(notebook.id);
  const line = document.getElementById('current-notebook-sharing');
  line.hidden = !role;
  if (role) {
    const count = (syncState.members[notebook.id] ?? []).length || 1;
    line.textContent = t('share.sharedLine', { count, role: t('role.' + role) });
  }
  const shareButton = document.getElementById('btn-share-notebook');
  shareButton.hidden = !syncClient;
  shareButton.textContent = canEditNotebook(notebook) ? t('share.button') : t('share.people');
  document.querySelector('#view-notebook .new-reaction').hidden = !canCreateIn(notebook.id);
}


// -------------------------------------------------------------
// 4. INVITATIONS RECEIVED (in the side bar)
// -------------------------------------------------------------

function paintInvitations() {
  const invitations = syncUser ? syncState.invitations : [];
  document.getElementById('sidebar-invitations').hidden = invitations.length === 0;
  const list = document.getElementById('sidebar-invitation-list');
  list.innerHTML = '';
  for (const invitation of invitations) {
    const accept = create('button', 'btn-primary', t('share.accept'));
    accept.type = 'button';
    accept.addEventListener('click', () => acceptInvitation(invitation));
    const decline = create('button', '', t('share.decline'));
    decline.type = 'button';
    decline.addEventListener('click', () => declineInvitation(invitation));
    const buttons = create('div', 'invitation-buttons');
    buttons.append(accept, decline);

    const item = create('li', 'invitation');
    item.append(
      create('strong', '', invitation.notebook_name || '?'),
      create('span', 'muted', t('share.invitedBy', { email: invitation.invited_by || '?', role: t('role.' + invitation.role) })),
      buttons,
    );
    list.append(item);
  }
}

function dropInvitation(invitation) {
  syncState.invitations = syncState.invitations.filter(i => i !== invitation);
  saveSyncState();
  paintInvitations();
}

async function acceptInvitation(invitation) {
  if (!canLeaveEditor()) return;
  const { error } = await syncClient.rpc('accept_invitation', { nb: invitation.notebook_id });
  if (error) {
    alert(error.message);
    return;
  }
  dropInvitation(invitation);
  await synchronise(); // brings the notebook and its reactions
  if (findNotebook(invitation.notebook_id)) {
    setCurrentNotebook(invitation.notebook_id);
    showView('view-notebook');
  }
}

async function declineInvitation(invitation) {
  if (!confirm(t('share.confirmDecline', { name: invitation.notebook_name || '?' }))) return;
  const { error } = await syncClient.from('invitations').delete()
    .eq('notebook_id', invitation.notebook_id).eq('email', invitation.email);
  if (error) {
    alert(error.message);
    return;
  }
  dropInvitation(invitation);
}


// -------------------------------------------------------------
// 5. COMMENTS on a reaction (only in shared notebooks, need internet)
// -------------------------------------------------------------

const commentsBox = document.getElementById('comments-box');
const commentList = document.getElementById('comment-list');
const commentsStatus = document.getElementById('comments-status');
const commentText = document.getElementById('comment-text');

// Draws the comments of the reaction open in the editor
async function paintComments() {
  const exp = current;
  const shown = Boolean(exp && syncUser && notebookRole(exp.notebookId)
    && experiments.some(e => e.id === exp.id)); // a new reaction (not saved yet) has none
  commentsBox.hidden = !shown;
  if (!shown) return;

  commentList.innerHTML = '';
  if (!navigator.onLine) {
    commentsStatus.textContent = t('comments.offline');
    return;
  }
  commentsStatus.textContent = '…';
  const { data, error } = await syncClient.from('comments').select('*')
    .eq('experiment_id', exp.id).order('created_at');
  if (current !== exp) return; // another reaction was opened meanwhile
  if (error) {
    commentsStatus.textContent = error.message;
    return;
  }
  commentsStatus.textContent = data.length ? '' : t('comments.none');

  // The author of the reaction and the owner of the notebook mark them as resolved
  const mayResolve = isMine(exp) || notebookRole(exp.notebookId) === 'owner';
  for (const comment of data) {
    const isMe = comment.user_id === syncUser.id;
    const head = create('div', 'comment-head');
    head.append(
      create('strong', '', isMe ? t('share.you') : (comment.email || '?')),
      create('span', 'muted', formatDateTime(comment.created_at)),
    );
    if (comment.resolved) head.append(create('span', 'status-badge comment-resolved', t('comments.resolved')));

    const actions = create('div', 'comment-actions');
    if (mayResolve) {
      const resolve = create('button', '', t(comment.resolved ? 'comments.reopen' : 'comments.resolve'));
      resolve.type = 'button';
      resolve.addEventListener('click', () => setResolved(comment, !comment.resolved));
      actions.append(resolve);
    }
    if (isMe) {
      const remove = create('button', '', t('comments.delete'));
      remove.type = 'button';
      remove.addEventListener('click', () => deleteComment(comment));
      actions.append(remove);
    }

    const item = create('li', 'comment' + (comment.resolved ? ' resolved' : ''));
    item.append(head, create('p', 'comment-body', comment.body)); // textContent: safe
    if (actions.children.length) item.append(actions);
    commentList.append(item);
  }

  // Counter of the cards (💬) up to date
  const open = data.filter(c => !c.resolved).length;
  if (open) syncState.openComments[exp.id] = open;
  else delete syncState.openComments[exp.id];
  saveSyncState();
}

async function addComment() {
  const body = commentText.value.trim();
  if (!body || !current) return;
  const button = document.getElementById('btn-add-comment');
  button.disabled = true;
  const { error } = await syncClient.from('comments')
    .insert({ notebook_id: current.notebookId, experiment_id: current.id, body });
  button.disabled = false;
  if (error) {
    commentsStatus.textContent = error.message;
    return;
  }
  commentText.value = '';
  paintComments();
}

async function setResolved(comment, resolved) {
  const { error } = await syncClient.from('comments').update({ resolved }).eq('id', comment.id);
  if (error) commentsStatus.textContent = error.message;
  else paintComments();
}

async function deleteComment(comment) {
  if (!confirm(t('comments.confirmDelete'))) return;
  const { error } = await syncClient.from('comments').delete().eq('id', comment.id);
  if (error) commentsStatus.textContent = error.message;
  else paintComments();
}

document.getElementById('btn-add-comment').addEventListener('click', addComment);
