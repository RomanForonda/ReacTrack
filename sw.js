// =============================================================
//  ReacTrack · sw.js  (the "service worker")
//  A small program the browser keeps running next to the app. It saves
//  a copy of the app files so ReacTrack opens WITHOUT internet
//  (in the lab, in the cold room…).
//
//  How it answers each request for a file of the app:
//   1. gives the saved copy at once (fast, works offline), and
//   2. meanwhile downloads the new version and saves it for next time.
//  So after an update, the new version appears the SECOND time the app
//  is opened.
//
//  Requests to other websites (PubChem, Supabase) are not touched.
//
//  If you add a new .js or .css file to the app, add it to CORE_FILES
//  and change VERSION (e.g. 'v0.9.1'), so the phones take the new list.
// =============================================================

const VERSION = 'v0.13';
const CACHE = `reactrack-${VERSION}`;

// Files saved when the app is installed. The big libraries (structure
// editor, RDKit) are saved the first time they are used.
const CORE_FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest', 'logo.svg',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'lib/smiles-drawer.min.js', 'lib/qrcode.js', 'lib/supabase.js',
  'config.js', 'i18n.js', 'theme.js', 'pubchem.js', 'files.js', 'structures.js',
  'structure-editor.js', 'components.js', 'storage.js', 'characterization.js',
  'notebooks.js', 'search.js', 'substructure.js', 'route.js', 'timers.js',
  'report.js', 'backup.js', 'sync.js', 'sharing.js',
  'discover.js', 'sidebar.js', 'app.js',
];

// Installing: save the core files
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE_FILES)));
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

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  // Only files of the app itself (same website), and only reading (GET)
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // index.html opened with "?…" or "#…" is the same page
    const saved = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    const download = fetch(request)
      .then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      })
      .catch(() => saved); // no internet: the saved copy (or nothing)
    if (saved) {
      event.waitUntil(download); // update in the background
      return saved;
    }
    return (await download) ?? Response.error();
  })());
});
