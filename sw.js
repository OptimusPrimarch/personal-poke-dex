// Runs in the background on the hosted version so the tracker opens without a
// signal. Your progress is not stored here; it stays in the browser's storage.
const PAGE = 'page-v2';
const SPRITES = 'sprites-v1';
const FILES = ['./', 'style.css', 'data.js', 'rules.js', 'logic.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(PAGE).then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => ![PAGE, SPRITES].includes(k)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Page files: ask the internet first so updates show up, else use the saved copy.
// 'no-cache' makes the browser check for a newer file, so old and new never mix.
async function pageFile(request) {
  const cache = await caches.open(PAGE);
  const key = request.url.split('?')[0]; // one saved copy per file
  try {
    const response = await fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
    if (response.ok) await cache.put(key, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(key);
    if (saved) return saved;
    throw error;
  }
}

// Sprites never change, so use the saved copy whenever there is one.
async function sprite(request) {
  const cache = await caches.open(SPRITES);
  const saved = await cache.match(request.url);
  if (saved) return saved;
  const response = await fetch(request.url, { mode: 'cors' });
  if (response.ok) await cache.put(request.url, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === location.origin) event.respondWith(pageFile(request));
  else if (url.href.startsWith('https://raw.githubusercontent.com/PokeAPI/sprites/')) event.respondWith(sprite(request));
});
