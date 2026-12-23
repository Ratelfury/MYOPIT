const CACHE = 'myopit-2026.12.22-calculs2';
const FILES = ["./", "index.html", "style.css", "app.js", "content.js", "calc.js", "outil-abaque.html", "outil-apgar.html", "outil-brulures.html", "outil-doses.html", "outil-malinas.html", "version.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "atkinson-hyperlegible-latin-400-normal.woff2", "atkinson-hyperlegible-latin-700-normal.woff2", "img/image10.webp", "img/image11.webp", "img/image12.webp", "img/image13.webp", "img/image14.webp", "img/image15.webp", "img/image16.webp", "img/image17.webp", "img/image18.webp", "img/image19.webp", "img/image20.webp", "img/image21.webp", "img/image22.webp", "img/image23.webp", "img/image24.webp", "img/image25.webp", "img/image26.webp", "img/image27.webp", "img/image28.webp", "img/image29.webp", "img/image30.webp", "img/image31.webp", "img/image32.webp", "img/image33.webp", "img/image34.webp", "img/image35.webp", "img/image36.webp", "img/image37.webp", "img/image38.webp", "img/image39.webp", "img/image40.webp", "img/image41.webp", "img/image42.webp", "img/image43.webp", "img/image44.webp", "img/image45.webp", "img/image46.webp", "img/image47.webp", "img/image48.webp", "img/image49.webp", "img/image50.webp", "img/image51.webp", "img/image52.webp", "img/image53.webp", "img/image54.webp", "img/image55.webp", "img/image56.webp", "img/image57.webp", "img/image58.webp", "img/image59.webp", "img/image60.webp", "img/image61.webp", "img/image62.webp", "img/image63.webp", "img/image64.webp", "img/image65.webp", "img/image66.webp", "img/image67.webp", "img/image68.webp", "img/image8.webp", "img/image9.webp"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('myopit-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.match(key, {ignoreSearch: true}).then(hit => hit || fetch(e.request)));
});
