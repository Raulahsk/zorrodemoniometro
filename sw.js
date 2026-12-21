// Guarda la app en el móvil para que abra sin cobertura.
const V = 'zdm-v9';
const BASE = ['./', './index.html', './qrcode.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './red.js', './cripto.js', './sonidos.js', './sensores.js', './jsqr.js', './caza.html', './caza.js', './diplomas.js', './extras.html'];

// Cloudflare redirige caza.html → /caza: una respuesta «redirigida» no se puede servir a una navegación,
// así que se guarda una copia limpia.
const limpia = r => r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r;
const traer = u => fetch(u, { cache: 'no-cache' }).then(limpia);
// Cada página tiene su propia copia (antes toda navegación devolvía index.html).
const pagina = url => /\/caza(\.html)?$/.test(url.pathname) ? './caza.html' : /\/extras(\.html)?$/.test(url.pathname) ? './extras.html' : './';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(BASE.map(u => traer(u).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); }))))
    .then(() => self.skipWaiting()));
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
  const nav = req.mode === 'navigate';
  // Primero la copia guardada (abre al instante y sin red); de fondo se actualiza para la próxima vez.
  e.respondWith(caches.open(V).then(async c => {
    const key = nav ? pagina(url) : req;
    const guardada = await c.match(key, { ignoreSearch: true });
    const red = (nav ? traer(key) : fetch(req)).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(key, r.clone()); return r; }).catch(() => null);
    if (guardada) { e.waitUntil(red); return guardada; }
    return (await red) || Response.error();
  }));
});
