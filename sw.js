// Offline support: keeps a copy of the game on the device so it opens without internet.
// Serves the saved copy immediately and refreshes it in the background when online.
const CACHE = "beau-elevator-v2";
const FILES = ["./", "./index.html", "./icon.png", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = (await cache.match(req, { ignoreSearch: true })) ||
                   (req.mode === "navigate" ? await cache.match("./") : undefined);
    const fresh = fetch(req).then(res => {
      if (res && res.ok) cache.put(req.mode === "navigate" ? "./" : req, res.clone());
      return res;
    }).catch(() => cached);
    e.waitUntil(fresh.then(() => {}, () => {}));
    return cached || fresh;
  }));
});
