const CACHE_NAME = 'uk-quran-spa-shell-v1';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/images/Logo/logo-black-icon.webp',
  '/images/Logo/round-logo.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Explicitly exclude heavy media files and range requests from shell cache
  if (
    req.headers.has('range') ||
    url.pathname.startsWith('/audios/') ||
    url.pathname.startsWith('/videos/')
  ) {
    return;
  }

  // Cache-first for lightweight images, SVGs, and font payloads
  if (
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/level3-svg/') ||
    url.pathname.startsWith('/fonts/') ||
    url.pathname.endsWith('.svg')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  // SPA navigation: network-first, fallback to cached index.html when offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Network-first for JS, CSS, and other shell resources so deployments apply immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (req.destination === 'style' || req.destination === 'script')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
