// Guarda la app en el móvil para que abra sin cobertura.
const V = 'zdm-v7';
const BASE = ['./', './index.html', './qrcode.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './red.js', './cripto.js', './sonidos.js', './sensores.js', './jsqr.js', './caza.html', './caza.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fuente = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fuente) return;
  // Primero la copia guardada (abre al instante y sin red); de fondo se actualiza para la próxima vez.
  e.respondWith(caches.open(V).then(async c => {
    const key = req.mode === 'navigate' ? './' : req;
    const guardada = await c.match(key, { ignoreSearch: true });
    const red = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(key, r.clone()); return r; }).catch(() => null);
    if (guardada) { e.waitUntil(red); return guardada; }
    return (await red) || Response.error();
  }));
});
