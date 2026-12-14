// Primer la xarxa i, si no n'hi ha, la còpia desada: així una versió nova surt a l'instant
// i l'app s'obre igualment sense connexió. Supabase i la CDN no passen per aquí.
const CACHE = 'onmengem-v1';
const FITXERS = [
  './', './index.html', './estils.css', './config.js', './js/app.js', './js/dades-inicials.js',
  './manifest.webmanifest', './icones/icona.svg', './icones/icona-192.png', './icones/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FITXERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claus) => Promise.all(claus.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copia));
        return resposta;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
