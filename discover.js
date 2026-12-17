// =============================================================
//  ReacTrack · discover.js
//  DISCOVER: public reactions of other researchers, to repeat them.
//
//  - The owner of a notebook can make it PUBLIC (edit the notebook).
//    Then its reactions marked "Done" appear here for any researcher
//    with a ReacTrack account: with spectra and photos, but never the
//    papers (copyright) nor e-mails.
//  - Each researcher appears with a PUBLIC PROFILE (name and institution,
//    in Settings), never with the e-mail.
//  - Reactions are rated with reproducibility reports (sharing.js), and
//    each researcher with the sum of the reports on his/her public
//    reactions: only real repetitions count, nobody gives stars.
//
//  The search runs in the cloud (function "discover" of supabase-sharing.sql),
//  so it needs internet. Nothing of Discover is saved on this device.
// =============================================================

const discoverList = document.getElementById('discover-list');
const discoverStatus = document.getElementById('discover-status');
const discoverSearch = document.getElementById('discover-search');
const discoverAuthorBox = document.getElementById('discover-author');
let discoverAuthor = null; // { id, name, institution } when looking at one researcher
let discoverTurn = 0;      // to ignore old answers if a new search was started


// -------------------------------------------------------------
// 1. THE "DISCOVER" VIEW
// -------------------------------------------------------------

// Called by paintView (app.js) every time the view is shown
function paintDiscover() {
  const problem = !syncClient || !syncUser ? t('discover.needAccount')
    : syncState.discoverReady === false ? t('share.notInstalled')
    : !navigator.onLine ? t('comments.offline')
    : '';
  if (problem) {
    discoverList.innerHTML = '';
    discoverAuthorBox.hidden = true;
    discoverStatus.textContent = problem;
    return;
  }
  runDiscover();
}

async function runDiscover() {
  const turn = ++discoverTurn;
  discoverStatus.textContent = '…';
  const { data, error } = await syncClient.rpc('discover', {
    search: discoverSearch.value.trim(),
    author: discoverAuthor?.id ?? null,
    max_rows: 60,
  });
  if (turn !== discoverTurn || activeView !== 'view-discover') return; // a newer search, or the view was left
  if (error) {
    discoverStatus.textContent = isMissingTable(error) ? t('share.notInstalled') : error.message;
    return;
  }
  await paintDiscoverAuthor(turn);
  // (v0.22) Without the people I blocked and what I reported (moderation.js)
  const rows = data.filter(shownInDiscover);
  discoverList.innerHTML = '';
  for (const row of rows) discoverList.append(createDiscoverCard(row));
  discoverStatus.textContent = rows.length ? t('discover.count', { count: rows.length }) : t('discover.none');
}

// Card of a public reaction: code, title, scheme, author, reproducibility
function createDiscoverCard(row) {
  const exp = row.data;
  const header = create('div', 'card-header');
  header.append(create('strong', '', exp.code || ''));
  const counts = { reproduced: row.reproduced, partial: row.partial, failed: row.failed };
  const summary = reportSummaryShort(counts); // (sharing.js) "(tick) 2 · (cross) 1"
  const badge = create('span', 'status-badge badge-reports');
  badge.append(summary ?? t('discover.notRepeated'));
  header.append(badge);

  // The author: tapping the name shows his/her rating and public reactions
  const author = create('button', 'author-link', row.author_name || t('discover.noName'));
  author.type = 'button';
  author.addEventListener('click', (event) => {
    event.stopPropagation(); // do not open the reaction
    showDiscoverAuthor({ id: row.owner_id, name: row.author_name, institution: row.institution, domain: row.author_domain });
  });
  const byLine = create('div', 'muted discover-by');
  byLine.append(author);
  if (row.author_domain) byLine.append(' ', domainBadge(row.author_domain)); // "(tick) dtu.dk"
  const details = [row.institution, exp.date].filter(Boolean).join(' · ');
  if (details) byLine.append(document.createTextNode(' · ' + details));
  // (v0.22) "Report" — not on my own reactions (moderation.js)
  if (row.owner_id !== syncUser?.id) byLine.append(flagButton(row));

  const miniScheme = create('div', 'scheme compact');
  const card = create('li', 'card');
  card.append(header, create('div', '', exp.title || t('card.untitled')), miniScheme, byLine);
  const tags = tagsOf(exp);
  if (tags.length) {
    const tagLine = create('div', 'tag-line');
    for (const tag of tags) tagLine.append(create('span', 'tag', '# ' + tag));
    card.append(tagLine);
  }
  onCardActivate(card, () => openPublicReaction(row)); // (app.js)
  drawMiniSchemeLater(miniScheme, exp); // when it is about to be seen (structures.js)
  return card;
}

// Opens a public reaction in the editor, read only (nothing is saved here).
// "Duplicate" copies it to one of my notebooks to repeat it.
function openPublicReaction(row) {
  // One of MY reactions: better the full one of this device (it can be edited there)
  const local = row.owner_id === syncUser?.id && experiments.find(e => e.id === row.experiment_id);
  if (local) {
    openEditor(structuredClone(local));
    return;
  }
  openEditor({
    ...structuredClone(row.data),
    ownerId: row.owner_id,
    publicAuthor: row.author_name || t('discover.noName'),
    isPublic: true, // → read only (canEdit in sharing.js)
  });
}

// Looking at one researcher: his/her rating and only his/her reactions
function showDiscoverAuthor(author) {
  discoverAuthor = author;
  discoverSearch.value = '';
  runDiscover();
  window.scrollTo(0, 0);
}

// Box at the top with the rating of the researcher being looked at
async function paintDiscoverAuthor(turn) {
  discoverAuthorBox.hidden = !discoverAuthor;
  if (!discoverAuthor) return;
  const { data: stats, error } = await syncClient.rpc('user_stats', { uid: discoverAuthor.id });
  if (turn !== discoverTurn) return;
  discoverAuthorBox.innerHTML = '';
  const back = create('button', 'btn-edit', t('discover.allResearchers'));
  back.type = 'button';
  back.addEventListener('click', () => showDiscoverAuthor(null));
  const head = create('div', 'card-header');
  head.append(create('strong', '', discoverAuthor.name || t('discover.noName')), back);
  discoverAuthorBox.append(head);
  if (discoverAuthor.domain) discoverAuthorBox.append(domainBadge(discoverAuthor.domain));
  if (discoverAuthor.institution) discoverAuthorBox.append(create('div', 'muted', discoverAuthor.institution));
  if (!error && stats) discoverAuthorBox.append(joinParts(create('p', 'author-rating'), ratingParts(stats))); // (app.js)
  discoverAuthorBox.append(authorModerationButtons(discoverAuthor)); // (v0.22) report / block (moderation.js)
}

// "8 public reactions · 3 repeated by others · (tick) 4 · (~) 1 · (cross) 1 · 75 % success"
// Success = (reproduced + half of the partial ones) / all reports.
function ratingParts(stats) {
  const parts = [
    t('discover.reactions', { count: stats.reactions }),
    t('discover.tested', { count: stats.tested }),
  ];
  const total = stats.reproduced + stats.partial + stats.failed;
  if (total) {
    parts.push(reportSummaryShort(stats));
    const percent = Math.round(100 * (stats.reproduced + stats.partial / 2) / total);
    parts.push(t('discover.success', { percent }));
  }
  return parts;
}

document.getElementById('btn-discover-search').addEventListener('click', () => runDiscover());
discoverSearch.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') runDiscover();
});
discoverSearch.addEventListener('search', () => runDiscover()); // the ✕ of the search field


// -------------------------------------------------------------
// 2. MY PUBLIC PROFILE (in Settings)
// -------------------------------------------------------------

// Downloads my profile (called by fetchSharing in each synchronisation)
async function fetchMyProfile() {
  const { data, error } = await syncClient.from('profiles').select('*').eq('user_id', syncUser.id);
  if (isMissingTable(error)) {
    syncState.discoverReady = false; // the cloud has an older supabase-sharing.sql
    return;
  }
  if (error) throw error;
  syncState.discoverReady = true;
  syncState.myProfile = data[0] ?? null;
}

// Box in the settings window, under the account (called by paintSyncPanel)
function paintProfilePanel() {
  const panel = document.getElementById('profile-panel');
  panel.innerHTML = '';
  panel.hidden = !syncUser || syncState.discoverReady === false;
  if (panel.hidden) return;

  const name = create('input');
  name.maxLength = 80;
  name.placeholder = t('profile.name');
  name.value = syncState.myProfile?.display_name ?? '';
  const institution = create('input');
  institution.maxLength = 120;
  institution.placeholder = t('profile.institution');
  institution.value = syncState.myProfile?.institution ?? '';
  const message = create('p', 'muted', syncState.myProfile ? '' : t('profile.missing'));
  // My verified domain (or why there is none)
  const domainText = () => syncState.myProfile?.email_domain
    ? t('profile.domain', { domain: syncState.myProfile.email_domain })
    : t('profile.noDomain');
  const domainLine = create('p', 'muted', syncState.myProfile ? domainText() : '');

  const save = create('button', 'btn-primary', t('profile.save'));
  save.type = 'button';
  save.addEventListener('click', async () => {
    const profile = {
      user_id: syncUser.id,
      display_name: name.value.trim(),
      institution: institution.value.trim() || null,
      updated_at: new Date().toISOString(),
    };
    if (profile.display_name.length < 2) {
      message.textContent = t('profile.nameShort');
      return;
    }
    message.textContent = '…';
    const { error } = await syncClient.from('profiles').upsert(profile, { onConflict: 'user_id' });
    if (error) {
      message.textContent = friendlyError(error);
      return;
    }
    await fetchMyProfile(); // read it back: the server adds the verified domain
    syncState.myProfile ??= profile;
    saveSyncState();
    domainLine.textContent = domainText();
    message.textContent = t('profile.saved');
  });
  const buttons = create('div', 'dialog-buttons');
  buttons.append(save);

  panel.append(
    create('h3', '', t('profile.title')),
    create('p', 'muted', t('profile.explanation')),
    domainLine,
    name, institution, buttons, message,
  );
}

// After making a notebook public (notebooks.js): without a public name,
// offer to fill it in, so the reactions do not appear as "no name".
function askForProfileIfMissing() {
  if (!syncUser || syncState.myProfile?.display_name) return;
  if (confirm(t('profile.askNow'))) document.getElementById('settings-dialog').showModal();
}


// -------------------------------------------------------------
// 3. PUBLIC NOTEBOOKS: small helpers for the other files
// -------------------------------------------------------------

// "(tick) dtu.dk": domain of the CONFIRMED e-mail of a researcher, written by the
// server (supabase-sharing.sql), so nobody can pretend to be from a university
// with a made-up name. Free e-mail services (gmail…) show no domain.
function domainBadge(domain) {
  const badge = create('span', 'domain-badge');
  badge.append(withIcon('check', domain)); // (icons.js)
  badge.title = t('profile.domainTitle', { domain });
  return badge;
}

function isPublicNotebook(notebookId) {
  return findNotebook(notebookId)?.visibility === 'public';
}

// Names to show for the people who sent reports: their public name (and
// institution); if they have none, the e-mail I already know from my shared
// notebooks; otherwise "no name". (Used by the reports of sharing.js.)
async function reporterNames(reports) {
  const ids = [...new Set(reports.map(report => report.user_id))];
  const names = {};
  for (const id of ids) names[id] = syncState.people[id] || t('discover.noName');
  if (ids.length && syncState.discoverReady !== false) {
    const { data } = await syncClient.from('profiles').select('user_id, display_name, institution, email_domain').in('user_id', ids);
    for (const profile of data ?? []) {
      // e.g. "Ana Ruiz · DTU Chemistry · dtu.dk"
      names[profile.user_id] = [profile.display_name, profile.institution,
        profile.email_domain].filter(Boolean).join(' · ');
    }
  }
  return names;
}
