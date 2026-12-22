// Filled in by finish-web.mjs. Saves the whole app on first visit, then serves it from the device.
// A new version is downloaded in the background and takes over the next time the app is opened,
// so a running page never mixes files from two versions.
const PREFIX = 'trend-tracker-';
const CACHE = PREFIX + __VERSION__;
const FILES = __FILES__;
const scoped = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(scoped(f), { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))),
    ),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const wanted = request.mode === 'navigate' ? scoped('./') : request.url;
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(wanted)).then((saved) => saved ?? fetch(request)),
  );
});
