// =============================================================
//  ReacTrack · files.js
//  Stores the papers (PDF) and photos inside the browser,
//  using IndexedDB.
//
//  Why not in localStorage, like the experiments?
//  localStorage only holds ~5 MB and only text. IndexedDB holds
//  big files (hundreds of MB, depending on the free space).
//
//  Each file is stored under an "id". The experiment only keeps a
//  list with the file's details: { id, name, type, size, category }.
// =============================================================

const DATABASE_NAME = 'reactrack';
// The store keeps its Spanish name from v0.3 ("archivos" = files):
// renaming it would hide the files that are already saved.
const FILE_STORE = 'archivos';

// Asks the browser not to delete this data even if space runs low.
// (Some browsers grant it without asking, others ignore it.)
navigator.storage?.persist?.();

// Opens the database (creates it the first time). It is opened only once
// and reused: that is why we keep the "promise" in a variable.
let databasePromise = null;
function openDatabase() {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(FILE_STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return databasePromise;
}

// Runs one operation on the file store and waits until it finishes.
// IndexedDB works with "events"; here we turn that into something that
// can be used with await, which is easier to read.
async function fileOperation(mode, action) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(FILE_STORE, mode);
    const request = action(transaction.objectStore(FILE_STORE));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error); // e.g. out of space
  });
}

// --- The three functions used by the rest of the app ---

function saveFile(id, file) {
  return fileOperation('readwrite', store => store.put(file, id));
}

function readFile(id) {
  return fileOperation('readonly', store => store.get(id));
}

function deleteFile(id) {
  return fileOperation('readwrite', store => store.delete(id));
}

// Deletes EVERY file saved in this browser. Only used when somebody
// erases their account and asks to clean this device too (account.js).
function deleteAllFiles() {
  return fileOperation('readwrite', store => store.clear());
}
