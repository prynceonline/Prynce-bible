/* PRYNCE BIBLE service worker v4.
 * Cache only this app's own shell; do not delete unrelated Wix/app caches.
 * Navigation is network-first so users receive published updates; offline falls back
 * to the last cached homepage. Static same-origin assets are cache-first.
 * Scripture/API payloads remain governed by translation-specific licences.
 */
const CACHE = "prynce-bible-shell-v5";
const SHELL = ["./","./index.html","./styles.css","./app.js","./edition-catalog.js","./faith-workspace.js","./rooted-inspired.js","./study-tools.js","./inspiration.js","./manifest.json","./assets/prynce-bible.svg"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("prynce-bible-shell-") && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE);
          await cache.put("./index.html", fresh.clone());
        }
        return fresh;
      } catch {
        const cache = await caches.open(CACHE);
        return (await cache.match("./index.html")) || (await cache.match("./"));
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response && response.ok && response.type === "basic") await cache.put(request, response.clone());
    return response;
  })());
});
