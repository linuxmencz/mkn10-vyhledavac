/* Offline cache: při změně stránky zvyš číslo verze, ať se cache obnoví */
const CACHE = 'mkn10-v9';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    // Mazat jen vlastní staré verze; na stejné adrese mají mezipaměti i jiné aplikace
    caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('mkn10-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Síť má přednost (aktuální verze), při výpadku se vrátí cache */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => {
      // Chybu serveru (404, 503…) neukládat, přepsala by funkční offline verzi
      if (!r.ok) return caches.match(e.request).then(c => c || r);
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
