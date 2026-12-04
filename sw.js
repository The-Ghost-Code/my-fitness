const CACHE_PREFIX = 'my-fitness:' + self.registration.scope + ':';
const CACHE = CACHE_PREFIX + 'v12';
const ASSETS = [
  './', './index.html', './app.css', './theme.js', './storage.js', './tracker.js', './routines.js',
  './profile.js', './timer.js', './reminders.js', './supplement-catalog.js', './supplements.js', './updates.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'
];
const assetUrls = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
    ASSETS.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }))
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data !== 'install-update' || !event.source) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (windows.some(client => client.id !== event.source.id && client.url.startsWith(self.registration.scope))) {
      event.source.postMessage('close-other-copies');
      return;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate') {
    url.search = '';
    url.hash = '';
  }
  if (!assetUrls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const response = await cache.match(url.href);
    return response || fetch(event.request);
  })());
});
