// =============================================================
//  ReacTrack · account.js
//  PRIVACY AND END OF THE ACCOUNT (in ⚙️ Settings, group "Privacy and data").
//
//  Two things live here:
//
//  1. The PRIVACY note: what the app keeps, where, and who can see it.
//     The text itself is in i18n.js ('privacy.text'), so it can be fixed
//     without touching this file.
//
//  2. "DELETE MY ACCOUNT AND MY DATA": really erases everything of that
//     person from the cloud. The steps, in this order:
//        a) it is explained, and a full backup is offered first;
//        b) the person types their own e-mail (a confirm() window is too
//           easy to accept by mistake for something that cannot be undone);
//        c) their files (papers, photos, spectra) are removed from the
//           cloud storage;
//        d) delete_my_account() erases the account and, with it, every row
//           that belongs to it (supabase-inventory-and-account.sql);
//        e) it signs out and offers to clean this device as well.
//
//  The function in Supabase never takes an account as an argument: it
//  always erases the one that is signed in. So nobody can erase anybody else.
// =============================================================

const deleteAccountButton = document.getElementById('btn-delete-account');
const accountStatus = document.getElementById('account-status');

// The button only makes sense with an account: sync.js calls this
// whenever somebody signs in or out.
function paintAccountPanel() {
  if (!deleteAccountButton) return;
  deleteAccountButton.hidden = !syncUser;
  accountStatus.textContent = '';
}

// Removes from the cloud the files of this person (their folder of the
// "files" storage). Papers, photos and spectra.
// If this fails it is not serious: the account is erased anyway, and a file
// without an account is unreachable. So it never stops the rest.
async function deleteMyFilesFromCloud() {
  try {
    const { data, error } = await syncClient.storage.from('files').list(syncUser.id, { limit: 1000 });
    if (error || !data?.length) return;
    const paths = data.map(file => `${syncUser.id}/${file.name}`);
    await syncClient.storage.from('files').remove(paths);
  } catch (error) {
    console.warn('files not removed', error);
  }
}

// Everything of this app that is kept in this browser: the notebooks and
// the rest (localStorage), the files (IndexedDB) and the copy of the app
// that lets it work offline.
async function cleanThisDevice() {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('reactrack-')) localStorage.removeItem(key);
  }
  await deleteAllFiles(); // (files.js)
  if (window.caches) {
    for (const name of await caches.keys()) await caches.delete(name);
  }
}

async function deleteMyAccount() {
  if (!syncUser || !syncClient) return;

  // a) What is going to happen (it also warns about the shared notebooks)
  if (!confirm(t('privacy.deleteWarning', { email: syncUser.email }))) return;

  // A backup first: it is the last moment to keep the work
  if (confirm(t('privacy.deleteBackupFirst'))) {
    await exportBackup(); // (backup.js)
    if (!confirm(t('privacy.deleteAfterBackup'))) return;
  }

  // b) Typing the e-mail: this cannot be undone
  const typed = prompt(t('privacy.deleteTypeEmail', { email: syncUser.email }), '');
  if (typed === null) return;
  if (typed.trim().toLowerCase() !== syncUser.email.toLowerCase()) {
    alert(t('privacy.deleteEmailWrong'));
    return;
  }

  deleteAccountButton.disabled = true;
  accountStatus.textContent = t('privacy.deleting');
  try {
    await deleteMyFilesFromCloud();                       // c)
    const { error } = await syncClient.rpc('delete_my_account'); // d)
    if (error) throw error;
    await syncClient.auth.signOut().catch(() => {});      // e)

    // The account no longer exists: the data of this device would never
    // be synchronised again, so it is offered to clean it too.
    if (confirm(t('privacy.deleteCleanDevice'))) {
      await cleanThisDevice();
      location.reload();
      return;
    }
    // Signing out already leaves the app as it was before entering: the
    // notebooks of this device stay, now only in this device.
    accountStatus.textContent = '';
    deleteAccountButton.disabled = false;
    paintAccountPanel();
    alert(t('privacy.deleted'));
  } catch (error) {
    deleteAccountButton.disabled = false;
    // The function is not in Supabase yet
    const missing = /function .*delete_my_account|schema cache|does not exist/i.test(error.message ?? '');
    accountStatus.textContent = missing
      ? t('privacy.deleteNotConfigured')
      : t('privacy.deleteError', { error: error.message || String(error) });
  }
}

deleteAccountButton?.addEventListener('click', deleteMyAccount);
