const CACHE_VERSION = 'hpc-reading-v1';
const BIBLE_CACHE = 'hpc-bible-books-v1';

const APP_SHELL = [
  '/reading-plan/',
  '/reading-plan.webmanifest',
  '/images/cropped-hpc-192x192.png',
  '/images/cropped-hpc-270x270.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_VERSION && k !== BIBLE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for immutable per-book Bible JSON files
  if (url.pathname.startsWith('/data/bible/')) {
    event.respondWith(
      caches.open(BIBLE_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          cache.put(req, fresh.clone());
        }
        return fresh;
      })
    );
    return;
  }

  // Network-first with offline cache fallback for /reading-plan/ page & manifest
  if (
    url.pathname === '/reading-plan' ||
    url.pathname === '/reading-plan/' ||
    url.pathname === '/reading-plan.webmanifest'
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/reading-plan/')))
    );
  }
});
