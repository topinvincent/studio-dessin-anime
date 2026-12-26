// Pilou sans internet : réseau d'abord (mises à jour), copie locale sinon. Le cerveau est gardé par WebLLM dans ses propres caches.
const C = 'pilou-v4', F = ['./', 'pilou.js', 'slime.js', 'repas.js', 'expressions.js', 'vignettes.jpg', 'worker.js', 'web-llm.js', 'icone.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('pilou-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.open(C).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || (e.request.mode === 'navigate' ? caches.open(C).then(c => c.match('./')) : Response.error()))));
});
