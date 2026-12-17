const CACHE_NAME = 'uk-quran-shell-v2';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/style.css',
  '/CSS/shared-ui.css',
  '/CSS/learn-arabic.css',
  '/images/Logo/logo-black-icon.webp',
  '/images/Logo/round-logo.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache heavy media files or range requests in the shell cache
  if (
    req.headers.has('range') ||
    url.pathname.startsWith('/audios/') ||
    url.pathname.startsWith('/videos/')
  ) {
    return;
  }

  // Cache-first for lightweight images and SVGs
  if (url.pathname.startsWith('/images/') || url.pathname.endsWith('.svg')) {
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

  // Network-first for HTML, JS, and CSS so updates apply immediately
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && (req.destination === 'document' || req.destination === 'style' || req.destination === 'script')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
