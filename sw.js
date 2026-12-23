// Rede primeiro, para nunca prender na versão antiga. Sem a resposta inteira e boa em 2 s, usa a guardada.
const CACHE = 'high-tide-2';
const BASE = ['./', 'manifest.webmanifest', 'fonts/bricolage-latin.woff2', 'icones/icone-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
// Só limpa o que é deste app: outros apps no mesmo endereço dividem os caches.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(l => Promise.all(l.filter(k => k.startsWith('high-tide-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const rede = fetch(e.request, { cache: 'no-cache' }).then(async r => {
      if (r.ok) { const c = r.clone(); await r.clone().arrayBuffer(); cache.put(e.request, c).catch(() => {}); } // só guarda depois de chegar inteira
      return r;
    });
    const guardada = await cache.match(e.request, { ignoreSearch: true });
    if (!guardada) return rede;
    rede.catch(() => {});
    return Promise.race([rede.then(r => r.ok ? r : guardada, () => guardada), new Promise(ok => setTimeout(ok, 2000, guardada))]);
  })());
});
