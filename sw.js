// Guarda o aplicativo no aparelho para abrir também sem internet. Ao mudar arquivos, aumente o número.
const V = 'biblioteca-v4', ARQ = ['./', 'index.html', 'app.css?v=4', 'app.js?v=4', 'visual.js?v=4', 'motor.js?v=4', 'nuvem.js?v=4', 'config.js', 'manifest.webmanifest', 'icone-192.png', 'letra.woff2', 'firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('biblioteca-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const k = r.clone(); caches.open(V).then(c => c.put(e.request, k)); } return r; }).catch(async () => { const c = await caches.open(V); return await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error()); }));
});
