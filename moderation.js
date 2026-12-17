// =============================================================
//  ReacTrack · moderation.js   (v0.22)
//  KEEPING "DISCOVER" CLEAN: report and block.
//
//  REPORT (a public reaction, or a person): a short reason and, if you
//  want, a few words. It goes to the table "flags" of the cloud, which
//  only the manager of the app reads (supabase-sharing.sql, moderation).
//  Something reported by 3 different people is hidden from Discover
//  until the manager looks at it. The person reported never learns who
//  reported them.
//
//  BLOCK (a person): their reactions disappear from YOUR Discover, at
//  once and only for you. It is kept on this device (localStorage), and
//  can be undone in ⚙️ Settings → Privacy and data.
//
//  What you reported also disappears from your Discover straight away.
// =============================================================

const BLOCKED_KEY = 'reactrack-blocked';   // [{ id, name }]
const FLAGGED_KEY = 'reactrack-flagged';   // ['owner/experiment', …] reported by me

const FLAG_REASONS = ['spam', 'offensive', 'dangerous', 'copyright', 'personal', 'other'];

const loadJson = (key) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch (error) { return []; }
};
let blockedPeople = loadJson(BLOCKED_KEY);
let flaggedByMe = loadJson(FLAGGED_KEY);

const isBlocked = (ownerId) => blockedPeople.some(person => person.id === ownerId);
const flagKey = (ownerId, experimentId) => `${ownerId}/${experimentId ?? ''}`;

// Should this row of Discover be shown to me? (discover.js)
function shownInDiscover(row) {
  return !isBlocked(row.owner_id)
    && !flaggedByMe.includes(flagKey(row.owner_id, row.experiment_id))
    && !flaggedByMe.includes(flagKey(row.owner_id, ''));
}


// -------------------------------------------------------------
// BLOCKING
// -------------------------------------------------------------

function blockPerson(person) {
  if (!person?.id || isBlocked(person.id)) return;
  blockedPeople.push({ id: person.id, name: person.name || t('discover.noName') });
  localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedPeople));
  paintBlockedList();
}

function unblockPerson(id) {
  blockedPeople = blockedPeople.filter(person => person.id !== id);
  localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedPeople));
  paintBlockedList();
}

// In Settings: "Blocked in Discover", with an "Unblock" button each
const blockedBox = document.getElementById('blocked-people');
function paintBlockedList() {
  blockedBox.innerHTML = '';
  blockedBox.hidden = blockedPeople.length === 0;
  if (!blockedPeople.length) return;
  blockedBox.append(create('p', 'muted', t('moderation.blockedTitle')));
  const list = create('ul', 'blocked-list');
  for (const person of blockedPeople) {
    const line = create('li');
    const button = create('button', 'btn-edit', t('moderation.unblock'));
    button.type = 'button';
    button.addEventListener('click', () => unblockPerson(person.id));
    line.append(create('span', '', person.name), button);
    list.append(line);
  }
  blockedBox.append(list);
}


// -------------------------------------------------------------
// REPORTING
// -------------------------------------------------------------

const flagDialog = document.getElementById('flag-dialog');
const flagForm = document.getElementById('flag-form');
const flagStatus = document.getElementById('flag-status');
let flagTarget = null; // { ownerId, experimentId ('' = the person), name, title }

// target: { ownerId, experimentId, name, title }
function openFlagDialog(target) {
  flagTarget = target;
  document.getElementById('flag-what').textContent = target.experimentId
    ? t('moderation.whatReaction', { title: target.title || '—', name: target.name || t('discover.noName') })
    : t('moderation.whatPerson', { name: target.name || t('discover.noName') });
  const reasons = flagForm.elements.reason;
  reasons.innerHTML = '';
  for (const reason of FLAG_REASONS) {
    const option = create('option', '', t('moderation.reason.' + reason));
    option.value = reason;
    reasons.append(option);
  }
  flagForm.elements.message.value = '';
  flagForm.elements.block.checked = false;
  flagStatus.textContent = '';
  flagForm.querySelector('[type="submit"]').disabled = false;
  flagDialog.showModal();
}

async function sendFlag() {
  if (!flagTarget || !syncClient || !syncUser) return;
  const submit = flagForm.querySelector('[type="submit"]');
  submit.disabled = true;
  flagStatus.textContent = '…';
  const { error } = await syncClient.from('flags').insert({
    owner_id: flagTarget.ownerId,
    experiment_id: flagTarget.experimentId || '',
    reason: flagForm.elements.reason.value,
    message: flagForm.elements.message.value.trim().slice(0, 1000) || null,
  });
  // Reported twice: it was already there, which is what matters
  if (error && error.code !== '23505') {
    submit.disabled = false;
    flagStatus.textContent = isMissingTable(error) // (sharing.js)
      ? t('moderation.notInstalled')
      : friendlyError(error);                       // (sharing.js) e.g. the daily limit
    return;
  }
  flaggedByMe.push(flagKey(flagTarget.ownerId, flagTarget.experimentId));
  localStorage.setItem(FLAGGED_KEY, JSON.stringify(flaggedByMe));
  if (flagForm.elements.block.checked) blockPerson({ id: flagTarget.ownerId, name: flagTarget.name });
  flagDialog.close();
  // Looking at the person just reported or blocked: back to everybody
  if (discoverAuthor?.id === flagTarget.ownerId && (!flagTarget.experimentId || isBlocked(flagTarget.ownerId))) {
    discoverAuthor = null;
  }
  if (activeView === 'view-discover') runDiscover();
  alert(t('moderation.thanks'));
}

flagForm.addEventListener('submit', (event) => {
  event.preventDefault(); // the window is closed by sendFlag, once it went well
  sendFlag();
});
document.getElementById('btn-cancel-flag').addEventListener('click', () => flagDialog.close());

// The small "Report" button of a card of Discover
function flagButton(row) {
  const button = create('button', 'icon-button flag-button');
  button.type = 'button';
  button.title = t('moderation.report');
  button.setAttribute('aria-label', t('moderation.report'));
  button.append(icon('flag')); // (icons.js)
  button.addEventListener('click', (event) => {
    event.stopPropagation(); // do not open the reaction
    openFlagDialog({ ownerId: row.owner_id, experimentId: row.experiment_id, name: row.author_name, title: row.data?.title || row.data?.code });
  });
  return button;
}

// The buttons "Report this person" and "Block" of the box of a researcher
function authorModerationButtons(author) {
  const line = create('div', 'actions-row');
  if (author.id === syncUser?.id) return line; // it is me
  const report = create('button', 'btn-edit', t('moderation.reportPerson'));
  report.type = 'button';
  report.addEventListener('click', () => openFlagDialog({ ownerId: author.id, experimentId: '', name: author.name }));
  const block = create('button', 'btn-edit', t('moderation.block'));
  block.type = 'button';
  block.addEventListener('click', () => {
    if (!confirm(t('moderation.confirmBlock', { name: author.name || t('discover.noName') }))) return;
    blockPerson(author);
    showDiscoverAuthor(null); // back to everybody, without them (discover.js)
  });
  line.append(report, block);
  return line;
}

// (drawn by paintSyncPanel of sync.js, once app.js has loaded create())
