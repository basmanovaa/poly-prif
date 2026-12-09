/* Офлайн-кэш «Поля приф».
   Файлы приложения отдаются из кэша, поэтому оно открывается без интернета.
   Новая версия скачивается в фоне и включается при следующем запуске.
   Запросы к GitHub (синхронизация) не кэшируются и идут напрямую. */
const CACHE = 'poly-prif-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './miku.jpg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  const isPage = req.mode === 'navigate';
  const cacheKey = isPage ? './index.html' : req;

  event.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(cacheKey, { ignoreSearch: true });
      const fresh = fetch(req, { cache: 'no-cache' })
        .then(res => {
          if (res && res.ok && res.type === 'basic') cache.put(cacheKey, res.clone());
          return res;
        })
        .catch(() => null);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      const res = await fresh;
      return res || new Response('Нет сети', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    })
  );
});
