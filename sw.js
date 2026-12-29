/* Upper Body 2027 service worker.
   Cache-first app shell so the app works fully offline after first load.
   Bump CACHE_VERSION on every deploy, in sync with APP_VERSION in app.js
   and version.json (the self-healing update check compares those).
   Workout logs live in localStorage and are NEVER touched by updates. */
const CACHE_VERSION = 'ubw-v17';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      /* cache:'reload' so a new worker never precaches stale files from
         the HTTP cache (GitHub Pages sends max-age=600). */
      .then((cache) => cache.addAll(APP_SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  /* version.json is the update ground truth: always network, never cached
     (the cache-first handler below matches ignoreSearch, which would
     otherwise pin the first copy forever). */
  if (new URL(event.request.url).pathname.endsWith('/version.json')) {
    event.respondWith(fetch(event.request.url, { cache: 'no-store', credentials: 'same-origin' }));
    return;
  }
  const accept = event.request.headers.get('accept') || '';
  const isNavigation = event.request.mode === 'navigate' || accept.includes('text/html');
  if (isNavigation) {
    /* Network-first for the page itself so a new deploy shows up on the
       next open instead of waiting for a cache-version swap; the cached
       shell is the offline fallback. no-store skips the HTTP cache too
       (GitHub Pages sends max-age=600). */
    event.respondWith(
      fetch(event.request.url, { cache: 'no-store', credentials: 'same-origin' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            return caches.open(CACHE_VERSION)
              .then((cache) => cache.put('./index.html', copy))
              .then(() => response)
              .catch(() => response);
          }
          return response;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true })
          .then((cached) => cached || caches.match(event.request, { ignoreSearch: true })))
    );
    return;
  }
  /* Static assets: cache-first (versioned cache swaps them on deploy). */
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
