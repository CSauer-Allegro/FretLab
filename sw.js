// FretLab service worker — lets the installed app open without the internet and stay up to date.
// Network first (so students always get the newest FretLab when online), cached copy when offline.
const CACHE = "fretlab-v0.9";
const CORE = ["./", "./download.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("fretlab-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  const isPage = req.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith("/index.html");
  const key = isPage && !url.pathname.endsWith("download.html") ? "./" : req;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const net = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(() => no(new Error("slow")), isPage ? 6000 : 10000))]);
      if (net && net.ok && net.type === "basic") cache.put(key, net.clone());
      return net;
    } catch (err) {
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) return hit;
      if (isPage){ const home = await cache.match("./"); if (home) return home; }
      throw err;
    }
  })());
});
