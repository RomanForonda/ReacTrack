// =============================================================
//  ReacTrack · sharing.js
//  SHARED NOTEBOOKS: roles, invitations and comments.
//  Also: ONE REACTION shared (read only) with someone outside, and
//  REPRODUCIBILITY REPORTS (sections 6–8 at the end).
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
  if (exp.isPublic) return false; // opened from Discover (discover.js): never edited there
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

// Author of a reaction to show on screen ("" if it is mine in a notebook that is not shared)
function authorLabel(exp) {
  if (isMine(exp)) return notebookRole(exp.notebookId) ? t('share.you') : '';
  // someone else's: from the people of my notebooks, or who shared it with me
  // (publicAuthor: public name, for a reaction opened from Discover)
  return exp.publicAuthor || syncState.people[exp.ownerId] || exp.ownerEmail || exp.sharedBy || '?';
}


// -------------------------------------------------------------
// 2. DURING EACH SYNCHRONISATION (called by sync.js)
// -------------------------------------------------------------

// Does an error say that the sharing tables do not exist yet?
// (supabase-sharing.sql was not run.)
function isMissingTable(error) {
  return error && (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202');
}

// Text of an error for the person: the limits against abuse of the cloud
// (supabase-sharing.sql, section 10) explained in words; any other error as it is.
function friendlyError(error) {
  const text = error?.message || String(error);
  if (/daily limit reached/.test(text)) return t('limits.daily');
  if (/limit reached: 50000/.test(text)) return t('limits.items');
  if (/items_data_size/.test(text)) return t('limits.reactionSize');
  return text;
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

  // Single reactions shared with me, and how many reproducibility reports each reaction has
  const sharedWithMe = await fetchSharedWithMe();
  const reportCounts = await fetchReportCounts(people);
  await fetchMyProfile(); // my public name, for Discover (discover.js)

  const changed = JSON.stringify([before, syncState.people, syncState.invitations, syncState.openComments,
    syncState.sharedWithMe, syncState.reportCounts])
    !== JSON.stringify([roles, people, invitations, openComments, sharedWithMe, reportCounts]);
  Object.assign(syncState, { roles, people, members, invitations, openComments, sharedWithMe, reportCounts });
  saveSyncState();
  return { joined, lost, changed };
}

const myEmail = () => (syncUser?.email || '').toLowerCase();

// Reactions that someone shared with MY e-mail: [{ share, exp }].
// They are kept apart from my notebooks (read only, in "Shared with me").
async function fetchSharedWithMe() {
  const { data: shares, error } = await syncClient.from('reaction_shares').select('*').eq('email', myEmail());
  if (isMissingTable(error)) { // the cloud has an older supabase-sharing.sql
    syncState.reportsReady = false;
    return [];
  }
  if (error) throw error;
  syncState.reportsReady = true;
  if (shares.length === 0) return [];

  const { data: rows, error: rowsError } = await syncClient.from('items').select('*')
    .eq('kind', 'experiment').in('id', shares.map(share => share.experiment_id));
  if (rowsError) throw rowsError;
  const list = [];
  for (const share of shares) {
    const row = rows.find(r => r.id === share.experiment_id && r.user_id === share.owner_id && !r.deleted);
    // (if it is also in one of my notebooks, it is already there)
    if (row && !experiments.some(e => e.id === row.id)) {
      list.push({ share, exp: { ...row.data, ownerId: row.user_id } });
    }
  }
  return list;
}

// Reports of the reactions on this device, counted: { reaction id: { reproduced, partial, failed } }
// Only those whose author is me or someone of my notebooks: the reports of all
// the public reactions of Discover are NOT downloaded (they could be thousands).
async function fetchReportCounts(people) {
  if (syncState.reportsReady === false) return {};
  const authors = [...new Set([syncUser.id, ...Object.keys(people)])];
  const rows = await fetchAllRows(() => syncClient.from('reports').select('experiment_id, outcome')
    .in('author_id', authors).order('created_at'));
  const counts = {};
  for (const row of rows) {
    const count = (counts[row.experiment_id] ??= { reproduced: 0, partial: 0, failed: 0 });
    count[row.outcome]++;
  }
  return counts;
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
// If the owner chose "each person keeps a copy" (notebook.leavePolicy = 'copy'),
// first my own reactions are copied into a new private notebook.
async function forgetNotebooks(notebookIds) {
  let changed = false;
  for (const id of notebookIds) {
    const notebook = findNotebook(id);
    if (notebook && isMine(notebook)) continue;
    if (notebook?.leavePolicy === 'copy') {
      await copyMyReactions(notebook);
    } else if (notebook) {
      // Even if they stay in the group: my reactions that NEVER reached the
      // cloud (written offline) only exist here. They are not destroyed:
      // they go to a private copy of the notebook.
      await copyMyReactions(notebook, exp => syncState.synced[syncKey('experiment', exp.id)] !== exp.modified);
    }
    for (const exp of notebookExperiments(id)) forgetItem('experiment', exp);
    if (notebook) forgetItem('notebook', notebook);
    changed = true;
  }
  return changed;
}

// Copies MY reactions of a shared notebook into a new notebook of mine
// "Name (copy)", with new identifiers and their files. (The originals stay
// in the group notebook.) which = optional filter (only some of them).
async function copyMyReactions(notebook, which = () => true) {
  const mine = notebookExperiments(notebook.id)
    .filter(exp => (!exp.ownerId || exp.ownerId === syncUser?.id) && which(exp));
  if (mine.length === 0) return;
  const now = new Date().toISOString();
  const copy = {
    id: newId(),
    name: `${notebook.name} (${t('share.copySuffix')})`,
    prefix: notebook.prefix,
    description: notebook.description || '',
    created: now,
    modified: now,
  };
  notebooks.push(copy);
  for (const exp of mine) {
    const attachments = [];
    for (const attachment of exp.attachments ?? []) {
      const newAttachment = { ...attachment, id: newId() };
      try {
        const file = await readFileAnywhere(attachment, exp.ownerId); // my own folder: still readable
        if (file) await saveFile(newAttachment.id, file);
      } catch (error) {
        // without the file: it is listed as "not on this device"
      }
      attachments.push(newAttachment);
    }
    const newExp = { ...structuredClone(exp), id: newId(), notebookId: copy.id, attachments, modified: now };
    delete newExp.ownerId; // the copy is mine (it is given my id when it is synchronised)
    delete newExp.ownerEmail;
    experiments.push(newExp);
  }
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
  // What happens to the reactions of someone who leaves: the owner decides
  leavePolicySelect.value = notebook.leavePolicy || 'group';
  leavePolicySelect.disabled = !iAmOwner;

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
    setShareStatus(friendlyError(error), true);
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
      const remove = create('button', 'btn-remove');
      remove.append(icon('close')); // ✕ (icons.js)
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
    const cancel = create('button', 'btn-remove');
    cancel.append(icon('close')); // ✕ (icons.js)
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
    setShareStatus(friendlyError(error), true);
  }
}

async function changeRole(member, role) {
  const { error } = await syncClient.from('members').update({ role })
    .eq('notebook_id', member.notebook_id).eq('user_id', member.user_id);
  if (error) setShareStatus(friendlyError(error), true);
  await paintShareDialog();
}

// Owner: "if someone leaves the notebook, their reactions…" stay / are also copied.
// It is saved in the notebook, so every member's app knows it.
const leavePolicySelect = document.getElementById('leave-policy');
leavePolicySelect.addEventListener('change', () => {
  sharingNotebook.leavePolicy = leavePolicySelect.value;
  sharingNotebook.modified = new Date().toISOString();
  saveNotebooks(); // (notebooks.js) → synchronised in a few seconds
});

// The text of the confirmations depends on that choice
const leaveText = (notebook) => t(notebook.leavePolicy === 'copy' ? 'share.theyKeepCopy' : 'share.theyStay');

async function removeMember(member) {
  if (!confirm(t('share.confirmRemove', { email: member.email, what: leaveText(sharingNotebook) }))) return;
  const { error } = await syncClient.from('members').delete()
    .eq('notebook_id', member.notebook_id).eq('user_id', member.user_id);
  if (error) setShareStatus(friendlyError(error), true);
  await paintShareDialog();
  synchronise(); // updates the list of people
}

async function cancelInvitation(invitation) {
  const { error } = await syncClient.from('invitations').delete()
    .eq('notebook_id', invitation.notebook_id).eq('email', invitation.email);
  if (error) setShareStatus(friendlyError(error), true);
  await paintShareDialog();
}

// Member or reader: leave the notebook. It disappears from this device.
async function leaveNotebook() {
  const notebook = sharingNotebook;
  if (!confirm(t('share.confirmLeave', { name: notebook.name, what: leaveText(notebook) }))) return;
  const { error } = await syncClient.from('members').delete()
    .eq('notebook_id', notebook.id).eq('user_id', syncUser.id);
  if (error) {
    setShareStatus(friendlyError(error), true);
    return;
  }
  await forgetNotebooks([notebook.id]);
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

// Line under the name of the notebook: "(people icon) Shared · 3 people · your role: member"
// and the buttons of the notebook view according to the role.
function paintNotebookSharing(notebook) {
  const role = notebookRole(notebook.id);
  const line = document.getElementById('current-notebook-sharing');
  line.hidden = !role;
  if (role) {
    const count = (syncState.members[notebook.id] ?? []).length || 1;
    line.replaceChildren(withIcon('users', t('share.sharedLine', { count, role: t('role.' + role) })));
  }
  // Public notebook: its "Done" reactions are in Discover (discover.js)
  document.getElementById('current-notebook-public').hidden = notebook.visibility !== 'public';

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
    alert(friendlyError(error));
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
    alert(friendlyError(error));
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
    commentsStatus.textContent = friendlyError(error);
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
    commentsStatus.textContent = friendlyError(error);
    return;
  }
  commentText.value = '';
  paintComments();
}

async function setResolved(comment, resolved) {
  const { error } = await syncClient.from('comments').update({ resolved }).eq('id', comment.id);
  if (error) commentsStatus.textContent = friendlyError(error);
  else paintComments();
}

async function deleteComment(comment) {
  if (!confirm(t('comments.confirmDelete'))) return;
  const { error } = await syncClient.from('comments').delete().eq('id', comment.id);
  if (error) commentsStatus.textContent = friendlyError(error);
  else paintComments();
}

document.getElementById('btn-add-comment').addEventListener('click', addComment);


// -------------------------------------------------------------
// 6. SHARE ONE REACTION (read only) with someone outside the notebook
//    e.g. a collaborator in another group, or someone who wants to repeat it.
//    The person needs a ReacTrack account with that e-mail; the reaction
//    appears in his/her side bar, in "Shared with me".
// -------------------------------------------------------------

const reactionShareDialog = document.getElementById('reaction-share-dialog');
const reactionShareList = document.getElementById('reaction-share-list');
const reactionShareEmail = document.getElementById('reaction-share-email');
const reactionShareStatus = document.getElementById('reaction-share-status');

// Only the author (or the owner of the notebook) can share it, once it is saved
function canShareReaction(exp) {
  return (isMine(exp) || notebookRole(exp.notebookId) === 'owner') && experiments.some(e => e.id === exp.id);
}

// The "Share reaction" button of the editor (called by openEditor in app.js)
function paintReactionSharing() {
  document.getElementById('btn-share-reaction').hidden = !syncClient || !canShareReaction(current);
}

function setReactionShareStatus(text, isError = false) {
  reactionShareStatus.textContent = text;
  reactionShareStatus.className = isError ? 'error-text' : 'muted';
}

async function openReactionShareDialog() {
  document.getElementById('reaction-share-title').textContent = t('reactionShare.title', { code: current.code });
  reactionShareEmail.value = '';
  reactionShareList.innerHTML = '';
  setReactionShareStatus('');
  reactionShareDialog.showModal();
  const problem = sharingProblem() || (syncState.reportsReady === false ? t('share.notInstalled') : '');
  document.getElementById('reaction-share-content').hidden = Boolean(problem);
  if (problem) {
    setReactionShareStatus(problem, true);
    return;
  }
  await paintReactionShares();
}

// The people the reaction is shared with (fresh from the cloud)
async function paintReactionShares() {
  const exp = current;
  const { data, error } = await syncClient.from('reaction_shares').select('*')
    .eq('experiment_id', exp.id).eq('owner_id', exp.ownerId || syncUser.id).order('created_at');
  if (error) {
    setReactionShareStatus(friendlyError(error), true);
    return;
  }
  reactionShareList.innerHTML = '';
  if (data.length === 0) reactionShareList.append(create('li', 'muted', t('reactionShare.nobody')));
  for (const share of data) {
    const row = create('li', 'member');
    const remove = create('button', 'btn-remove');
    remove.append(icon('close')); // ✕ (icons.js)
    remove.type = 'button';
    remove.title = t('reactionShare.stop');
    remove.addEventListener('click', async () => {
      const answer = await syncClient.from('reaction_shares').delete()
        .eq('experiment_id', share.experiment_id).eq('owner_id', share.owner_id).eq('email', share.email);
      if (answer.error) setReactionShareStatus(friendlyError(answer.error), true);
      await paintReactionShares();
    });
    row.append(create('span', 'member-email', share.email), create('span', 'member-role muted', t('role.reader')), remove);
    reactionShareList.append(row);
  }
}

async function shareReaction() {
  const exp = current;
  const email = reactionShareEmail.value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    setReactionShareStatus(t('share.badEmail'), true);
    return;
  }
  if (email === myEmail()) {
    setReactionShareStatus(t('share.notYourself'), true);
    return;
  }
  setReactionShareStatus('…');
  try {
    // The reaction must be in the cloud first (with its last changes)
    const saved = experiments.find(e => e.id === exp.id);
    if (syncState.synced[syncKey('experiment', exp.id)] !== saved.modified) await synchronise();
    const { error } = await syncClient.from('reaction_shares').insert({
      experiment_id: exp.id,
      owner_id: saved.ownerId || syncUser.id,
      email,
      title: `${exp.code} · ${exp.title || t('card.untitled')}`,
    });
    if (error?.code === '23505') throw new Error(t('reactionShare.already', { email }));
    if (error) throw error;
    reactionShareEmail.value = '';
    await paintReactionShares();
    setReactionShareStatus(t('reactionShare.done', { email }));
  } catch (error) {
    setReactionShareStatus(friendlyError(error), true);
  }
}

document.getElementById('btn-share-reaction').addEventListener('click', openReactionShareDialog);
document.getElementById('btn-reaction-share').addEventListener('click', shareReaction);
reactionShareEmail.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') shareReaction();
});
document.getElementById('btn-close-reaction-share').addEventListener('click', () => reactionShareDialog.close());


// -------------------------------------------------------------
// 7. "SHARED WITH ME" (side bar): single reactions of other people
// -------------------------------------------------------------

function paintSharedWithMe() {
  const list = syncUser ? syncState.sharedWithMe : [];
  document.getElementById('sidebar-shared').hidden = list.length === 0;
  const ul = document.getElementById('sidebar-shared-list');
  ul.innerHTML = '';
  for (const entry of list) {
    const active = activeView === 'view-editor' && current?.id === entry.exp.id;
    ul.append(sidebarItem(entry.exp.title || t('card.untitled'), entry.exp.code, active, () => {
      if (!canLeaveEditor()) return;
      openSharedReaction(entry);
    }));
  }
}

// Opens it in the editor, read only (it is not saved on this device).
// "Duplicate" makes a copy in one of my notebooks, to repeat it.
function openSharedReaction(entry) {
  openEditor({ ...structuredClone(entry.exp), sharedBy: entry.share.shared_by });
}

const isSharedWithMe = (id) => syncState.sharedWithMe.some(entry => entry.exp.id === id);


// -------------------------------------------------------------
// 8. REPRODUCIBILITY REPORTS
//    Someone who can see a reaction (a colleague of the notebook, or a
//    person it was shared with) repeats it and says: ✔ it worked,
//    ~ partly, ✖ it did not work, with the yield and notes. Never
//    anonymous, and nobody reports on his/her own reaction. The author
//    can answer each report. Science that can be checked.
// -------------------------------------------------------------

const reportsBox = document.getElementById('reports-box');
const reportList = document.getElementById('report-list');
const reportsStatus = document.getElementById('reports-status');
const OUTCOMES = ['reproduced', 'partial', 'failed'];
// Icon of each result (icons.js): a tick, a wave "~" and a cross
const OUTCOME_ICONS = { reproduced: 'check', partial: 'partial', failed: 'cross' };

// Short summary for the cards: "(tick) 2 · (cross) 1", as an element.
// null if nobody repeated it yet.
function reportSummaryShort(counts) {
  const parts = OUTCOMES.filter(o => counts[o]).map(o => withIcon(OUTCOME_ICONS[o], String(counts[o])));
  return parts.length ? joinParts(create('span', 'report-summary-short'), parts) : null; // (app.js)
}

async function paintReports() {
  const exp = current;
  const saved = experiments.some(e => e.id === exp.id) || isSharedWithMe(exp.id) || exp.isPublic;
  const shown = Boolean(syncUser && saved && syncState.reportsReady !== false);
  reportsBox.hidden = !shown;
  if (!shown) return;

  const mine = isMine(exp);
  document.getElementById('report-form').hidden = mine; // nobody reports on his/her own reaction
  reportList.innerHTML = '';
  document.getElementById('reports-summary').textContent = '';
  if (!navigator.onLine) {
    reportsStatus.textContent = t('comments.offline');
    return;
  }
  reportsStatus.textContent = '…';
  // (Not the e-mail: the reports of public reactions are seen by strangers)
  const { data, error } = await syncClient.from('reports')
    .select('id, experiment_id, author_id, user_id, outcome, yield_percent, notes, reply, replied_at, created_at')
    .eq('experiment_id', exp.id).eq('author_id', exp.ownerId || syncUser.id).order('created_at');
  // Public names of the people who reported (profiles, discover.js)
  const names = await reporterNames(data ?? []);
  if (current !== exp) return; // another reaction was opened meanwhile
  if (error) {
    reportsStatus.textContent = friendlyError(error);
    return;
  }
  reportsStatus.textContent = '';

  const counts = { reproduced: 0, partial: 0, failed: 0 };
  for (const report of data) counts[report.outcome]++;
  document.getElementById('reports-summary').textContent = data.length
    ? t('reports.summary', counts)
    : t(mine ? 'reports.noneMine' : 'reports.none');

  for (const report of data) {
    const isMe = report.user_id === syncUser.id;
    const badge = create('span', 'status-badge outcome-' + report.outcome);
    badge.append(withIcon(OUTCOME_ICONS[report.outcome], t('reports.badge.' + report.outcome)));
    const head = create('div', 'comment-head');
    head.append(
      create('strong', '', isMe ? t('share.you') : names[report.user_id]),
      create('span', 'muted', formatDateTime(report.created_at)),
      badge,
    );
    const item = create('li', 'comment report');
    item.append(head);
    if (report.yield_percent !== null && report.yield_percent !== undefined) {
      item.append(create('p', 'comment-body', t('reports.yieldValue', { value: report.yield_percent })));
    }
    if (report.notes) item.append(create('p', 'comment-body', report.notes));
    if (report.reply) {
      const reply = create('div', 'report-reply');
      reply.append(create('strong', '', t('reports.replyFrom')), create('p', 'comment-body', report.reply));
      item.append(reply);
    }

    const actions = create('div', 'comment-actions');
    if (mine) { // the author of the reaction answers
      const answer = create('button', '', t(report.reply ? 'reports.editReply' : 'reports.reply'));
      answer.type = 'button';
      answer.addEventListener('click', () => replyToReport(report));
      actions.append(answer);
    }
    if (isMe) {
      const remove = create('button', '', t('comments.delete'));
      remove.type = 'button';
      remove.addEventListener('click', () => deleteReport(report));
      actions.append(remove);
    }
    if (actions.children.length) item.append(actions);
    reportList.append(item);
  }

  // One report per person and reaction (so nobody can inflate a rating by
  // sending many): if I already sent one, the form is hidden.
  const alreadySent = data.some(report => report.user_id === syncUser.id);
  document.getElementById('report-form').hidden = mine || alreadySent;
  if (alreadySent && !mine) reportsStatus.textContent = t('reports.alreadySent');

  // Summary of the cards up to date
  if (data.length) syncState.reportCounts[exp.id] = counts;
  else delete syncState.reportCounts[exp.id];
  saveSyncState();
}

async function addReport() {
  const exp = current;
  const outcome = document.querySelector('input[name="report-outcome"]:checked')?.value;
  if (!outcome) {
    reportsStatus.textContent = t('reports.chooseOutcome');
    return;
  }
  const yieldText = document.getElementById('report-yield').value.replace(',', '.');
  const yieldPercent = yieldText === '' ? null : Number(yieldText);
  if (yieldPercent !== null && !(yieldPercent >= 0 && yieldPercent <= 100)) {
    reportsStatus.textContent = t('reports.badYield');
    return;
  }
  const button = document.getElementById('btn-add-report');
  button.disabled = true;
  const { error } = await syncClient.from('reports').insert({
    experiment_id: exp.id,
    author_id: exp.ownerId || syncUser.id,
    outcome,
    yield_percent: yieldPercent,
    notes: document.getElementById('report-notes').value.trim() || null,
  });
  button.disabled = false;
  if (error) {
    // 23505 = "duplicate": the cloud only accepts one report per person and reaction
    reportsStatus.textContent = error.code === '23505' ? t('reports.alreadySent') : friendlyError(error);
    return;
  }
  // Empty the form
  document.querySelectorAll('input[name="report-outcome"]').forEach(radio => { radio.checked = false; });
  document.getElementById('report-yield').value = '';
  document.getElementById('report-notes').value = '';
  paintReports();
}

async function replyToReport(report) {
  const text = prompt(t('reports.askReply'), report.reply || '');
  if (text === null) return; // "Cancel"
  const { error } = await syncClient.from('reports')
    .update({ reply: text.trim() || null, replied_at: text.trim() ? new Date().toISOString() : null })
    .eq('id', report.id);
  if (error) reportsStatus.textContent = friendlyError(error);
  else paintReports();
}

async function deleteReport(report) {
  if (!confirm(t('reports.confirmDelete'))) return;
  const { error } = await syncClient.from('reports').delete().eq('id', report.id);
  if (error) reportsStatus.textContent = friendlyError(error);
  else paintReports();
}

document.getElementById('btn-add-report').addEventListener('click', addReport);
