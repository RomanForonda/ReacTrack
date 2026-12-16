// =============================================================
//  ReacTrack · backup.js
//  FULL backup in a single .json file:
//  notebooks + reactions + papers + photos.
//
//  The files (PDF, photos) are stored inside the .json converted
//  to text ("base64"). That is why the backup takes up a bit more
//  (~⅓) than the original files.
// =============================================================

// File → text "data:application/pdf;base64,JVBERi0xLj…"
function fileToText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

// Text "data:…;base64,…" → file (Blob) again
function textToFile(dataText) {
  const [header, base64] = dataText.split(',');
  const type = header.match(/data:([^;]*)/)[1];  // e.g. "image/jpeg"
  const binary = atob(base64);                    // base64 → bytes (as text)
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type });
}

async function exportBackup() {
  const button = document.getElementById('btn-export');
  button.disabled = true;
  button.textContent = t('backup.preparing');
  try {
    // Gather all the papers and photos of all the reactions
    const files = {};
    for (const exp of experiments) {
      for (const attachment of exp.attachments ?? []) {
        const file = await readFileAnywhere(attachment, exp.ownerId); // also from the cloud (sync.js)
        if (file) files[attachment.id] = await fileToText(file);
      }
    }
    const backup = {
      format: 'reactrack',
      version: 4,   // v4 = data in English (app v0.7)
      created: new Date().toISOString(),
      notebooks,
      experiments,
      inventory, // the reagents of the group (inventory.js)
      files,
    };
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `reactrack-backup-${today()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000); // free the memory
  } catch (error) {
    alert(t('backup.exportError', { error: error.message }));
  } finally {
    button.disabled = false;
    button.textContent = t('backup.export');
  }
}

// Import a backup: it is MERGED with what is already there (reactions with
// the same identifier are replaced by the ones in the backup).
// Old backups are accepted too:
//  - up to v0.5: just a list of experiments (in Spanish)
//  - v0.6: { cuadernos, experimentos, archivos } (in Spanish)
//  - v0.7: { notebooks, experiments, files }
async function importBackup(file) {
  const data = JSON.parse(await file.text());
  const imported = Array.isArray(data) ? data : (data.experiments ?? data.experimentos);
  if (!Array.isArray(imported)) throw new Error('Invalid format');

  // 1) Files first: if they fail (e.g. out of space), nothing else is imported
  const files = Object.entries(data.files ?? data.archivos ?? {});
  for (const [id, dataText] of files) {
    await saveFile(id, textToFile(dataText));
  }
  // 2) Notebooks and reactions (converted to the current format if they are old)
  for (const notebook of (data.notebooks ?? data.cuadernos ?? []).map(upgradeNotebook)) {
    if (!findNotebook(notebook.id)) notebooks.push(notebook);
  }
  saveNotebooks();
  // A reaction that is already here is only replaced if the backup is MORE
  // RECENT: an old backup must not overwrite the work done since then
  // (and, with an account, that old version would also go to the cloud).
  let skipped = 0;
  for (const exp of imported.map(upgradeExperiment)) {
    const here = experiments.find(e => e.id === exp.id);
    if (here && (here.modified || '') >= (exp.modified || '')) {
      skipped++;
      continue;
    }
    putInList(exp);
  }
  prepareNotebooks(); // gives a notebook to the reactions that have none
  saveExperiments();

  // 3) Inventory: entries that are not here yet are added (inventory.js).
  // One already here is only replaced by a more recent version.
  for (const item of data.inventory ?? []) {
    const here = inventory.find(i => i.id === item.id);
    if (!here) inventory.push(item);
    else if ((here.modified || '') < (item.modified || '')) Object.assign(here, item);
  }
  if (data.inventory?.length) saveInventory();

  return { reactions: imported.length - skipped, skipped, files: files.length };
}

document.getElementById('btn-export').addEventListener('click', exportBackup);

document.getElementById('input-import').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const result = await importBackup(file);
    paintNotebooks();
    alert(t('backup.imported', result) + (result.skipped ? '\n' + t('backup.skipped', result) : ''));
  } catch (error) {
    alert(t('backup.importError', { error: error.message }));
  }
  event.target.value = ''; // allows importing the same file again
});
