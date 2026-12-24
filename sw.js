// Offline-Start: mit Netz immer die neueste Fassung, ohne (oder bei sehr langsamem) Netz die gespeicherte
const LAGER = 'marsdita-1';
const DATEIEN = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(LAGER).then(c => c.addAll(DATEIEN.map(d => new Request(d, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('marsdita-') && n !== LAGER).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const seite = e.request.mode === 'navigate', schluessel = seite ? './' : e.request;
  const netz = fetch(seite ? new Request(url.href, {cache: 'no-cache'}) : e.request).then(async a => {
    if (a.ok) await (await caches.open(LAGER)).put(schluessel, a.clone());
    return a;
  });
  e.waitUntil(netz.catch(() => {}));
  e.respondWith((async () => {
    const alt = await caches.match(schluessel, {ignoreSearch: true});
    if (!alt) return netz;
    const warten = new Promise(r => setTimeout(r, 3000, alt));
    return Promise.race([netz.then(a => a.ok ? a : alt).catch(() => alt), warten]);
  })());
});
