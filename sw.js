/* Upper Body 2027 service worker.
   Cache-first app shell so the app works fully offline after first load.
   Bump CACHE_VERSION on every deploy to ship updates.
   Workout logs live in localStorage and are NEVER touched by updates. */
const CACHE_VERSION = 'ubw-v10';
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
      .then((cache) => cache.addAll(APP_SHELL))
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
