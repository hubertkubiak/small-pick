// Service worker: keeps the whole app in the browser's cache so it opens
// offline. The build (see the `serviceWorker` plugin in vite.config.ts) fills in
// the list of files and a version that changes whenever any file changes.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = `smallpick-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

// Drop the caches of older versions.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('smallpick-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // Pages: the network first, so a new version shows up at once; the cached copy offline.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }

  // Scripts, styles and images have content hashes or rarely change: the cache first.
  // ignoreVary: module scripts are requested with an Origin header that the
  // precache requests lacked, so a "Vary: Origin" response would never match.
  event.respondWith(caches.match(request, { ignoreVary: true }).then((cached) => cached ?? fetch(request)));
});
