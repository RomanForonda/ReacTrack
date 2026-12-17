// =============================================================
//  ReacTrack · sw.js  (the "service worker")
//  A small program the browser keeps running next to the app. It saves
//  a copy of the app files so ReacTrack opens WITHOUT internet
//  (in the lab, in the cold room…).
//
//  How it answers each request for a file of the app (v0.14):
//   1. WITH internet: asks the server for the newest version (waiting at
//      most 3 seconds) and saves it. So a change uploaded to GitHub reaches
//      the phones the next time the app is opened, all files together.
//   2. WITHOUT internet (or a very slow one): gives the saved copy.
//  (Before v0.14 it gave the saved copy first and updated it in the
//  background: the new version only appeared the second time, and a cut
//  connection could mix files of two versions.)
//
//  Requests to other websites (PubChem, Supabase) are not touched.
//
//  If you add a new .js or .css file to the app, add it to CORE_FILES
//  and change VERSION (e.g. 'v0.9.1'), so the phones take the new list.
// =============================================================

const VERSION = 'v0.22';
const CACHE = `reactrack-${VERSION}`;

// Files saved when the app is installed. The big libraries (structure
// editor, RDKit) are saved the first time they are used.
const CORE_FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'logo.svg',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'lib/smiles-drawer.min.js', 'lib/qrcode.js', 'lib/supabase.js',
  'config.js', 'i18n.js', 'theme.js', 'icons.js', 'pubchem.js', 'files.js', 'structures.js',
  'structure-editor.js', 'components.js', 'storage.js', 'characterization.js',
  'notebooks.js', 'search.js', 'substructure.js', 'route.js', 'timers.js',
  'report.js', 'backup.js', 'sync.js', 'sharing.js', 'reactions.js', 'storage-advice.js', 'inventory.js',
  'discover.js', 'sidebar.js', 'decimal.js', 'safety.js', 'sections.js',
  'editor-bar.js', 'splash.js', 'feedback.js', 'account.js', 'empty.js', 'app.js',
  'captcha.js', 'moderation.js', 'privacy.html', 'privacy.js',
];

// Installing: save the core files. cache: 'reload' = straight from the
// server, not from the browser's own short-term memory (could be older).
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(CORE_FILES.map(file => new Request(file, { cache: 'reload' })))));
  self.skipWaiting(); // the new version takes over without waiting
});

// Activating: delete the copies of older versions
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const NETWORK_WAIT = 3000; // ms: slower than this → the saved copy

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Only files of the app itself (same website), and only reading (GET)
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // index.html opened with "?…" or "#…" is the same page
    const saved = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    // cache: 'no-cache' = ask the server if it changed (if not, it answers
    // "the same" without sending the file again: cheap)
    // (a page request, "navigate", cannot be copied with options: its address is used)
    const target = request.mode === 'navigate' ? request.url : request;
    const download = fetch(target, { cache: 'no-cache' })
      .then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      });
    if (!saved) return download.catch(() => Response.error());
    // With a saved copy: the newest one if it arrives in time, otherwise the copy
    const timeout = new Promise(resolve => setTimeout(() => resolve(saved), NETWORK_WAIT));
    event.waitUntil(download.catch(() => {})); // if it arrives late, it is saved for next time
    return Promise.race([download.catch(() => saved), timeout]);
  })());
});
