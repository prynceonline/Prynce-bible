/* PRYNCE BIBLE service worker v6.
 * Cache this app's shell and small, public Bible JSON responses only.
 * Full-translation downloads are stored in IndexedDB by app.js to avoid duplicate storage.
 * Never clear caches owned by Wix or other applications.
 */
const SHELL_CACHE = "prynce-bible-shell-v6";
const API_CACHE = "prynce-bible-api-v1";
const SHELL = ["./","./index.html","./styles.css","./app.js","./edition-catalog.js","./faith-workspace.js","./rooted-inspired.js","./study-tools.js","./inspiration.js","./manifest.json","./assets/prynce-bible.svg"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(SHELL_CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith("prynce-bible-shell-") && key !== SHELL_CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Cache individual Bible catalogue, book-list and chapter JSON files.
  // Do not cache the large /complete.json downloads here; IndexedDB owns those.
  if (url.origin === "https://bible.helloao.org" &&
      url.pathname.startsWith("/api/") &&
      url.pathname.endsWith(".json") &&
      !url.pathname.includes("/complete")) {
    event.respondWith((async () => {
      const cache = await caches.open(API_CACHE);
      const cached = await cache.match(request);
      const isCatalogue = url.pathname.endsWith("/available_translations.json");
      if (cached && !isCatalogue) return cached;
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) await cache.put(request, fresh.clone());
        return fresh;
      } catch (error) {
        if (cached) return cached;
        throw error;
      }
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put("./index.html", fresh.clone());
        }
        return fresh;
      } catch {
        const cache = await caches.open(SHELL_CACHE);
        return (await cache.match("./index.html")) || (await cache.match("./"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response && response.ok && response.type === "basic") await cache.put(request, response.clone());
    return response;
  })());
});
