const CACHE = 'ransel-kerjaku-v4';
const ASSETS = ['./', './index.html', './kolase.html', './qr.html', './algodoc.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './team.png', './qris.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const isPage = req.mode === 'navigate';
  if (isPage) {
    // Halaman: coba internet dulu supaya update langsung terbaca, cadangan dari cache saat offline
    // Jaringan dulu, tapi maksimal 4 detik; lewat itu pakai cache supaya tidak layar kosong di sinyal jelek
    const net = fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    });
    const wait = new Promise(r => setTimeout(() => r(null), 4000));
    e.respondWith(
      Promise.race([net, wait]).then(res => res || caches.match(req).then(h => h || net))
        .catch(() => caches.match(req).then(h => h || caches.match('./index.html')))
    );
    return;
  }
  // File lain: cache dulu, lalu simpan hasil unduhan baru (font, dll)
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok && res.type !== 'opaque') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => hit))
  );
});
