/* PRYNCE BIBLE custom service worker v16.
 * Wix reserves /sw.js for its own worker; this app worker must remain /prynce-sw.js.
 * Cache the app shell and small Bible JSON responses only. Complete Bible downloads
 * stay in IndexedDB. Only PRYNCE-owned cache namespaces are removed.
 */
const SHELL_CACHE = "prynce-bible-shell-v52";
const API_CACHE = "prynce-bible-api-v2";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./church-tv-ecosystem.css",
  "./church-tv-ecosystem.css?v=20261231-biblefirst2",
  "./prynce-full-ecosystem.css",
  "./psl-apple-reference-upgrade.css",
  "./two-page-shell.js",
  "./two-page-shell.css",
  "./apple-ecosystem.css",
  "./liquid-glass-reader.css",
  "./prynce-visibility-restoration.css",
  "./bible-first-glass.css",
  "./ecosystem-liquid-glass.css",
  "./ecosystem-controls.js",
  "./immersive-library.css",
  "./immersive-library.js",
  "./immersive-chapter-deck.css",
  "./immersive-chapter-deck.js",
  "./synchronized-listening-dock.css",
  "./synchronized-listening-dock.js",
  "./scripture-video-library.js",
  "./scripture-video-library.js?v=20261231-churchhub5",
  "./reader-study.css",
  "./reader-study.js",
  "./easy-mode.css",
  "./home-experience.css",
  "./app.js?v=20261231-v45",
  "./global-editions.js",
  "./edition-catalog.js",
  "./faith-workspace.js",
  "./rooted-inspired.js",
  "./study-tools.js",
  "./inspiration.js",
  "./easy-mode.js",
  "./home-experience.js",
  "./digital-reader.js",
  "./manifest.json",
  "./assets/prynce-bible.svg"
];

async function fetchWithTimeout(request, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(request, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key =>
        (key.startsWith("prynce-bible-shell-") && key !== SHELL_CACHE) ||
        (key.startsWith("prynce-bible-api-") && key !== API_CACHE)
      )
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  const isBibleJson =
    url.origin === "https://bible.helloao.org" &&
    url.pathname.startsWith("/api/") &&
    url.pathname.endsWith(".json") &&
    !url.pathname.includes("/complete");

  if (isBibleJson) {
    const refresh = caches.open(API_CACHE).then(cache =>
      fetchWithTimeout(request, 12000).then(response => {
        if (response && response.ok) return cache.put(request, response.clone()).then(() => response);
        return response;
      })
    );
    // Extend the worker event synchronously, before asynchronous cache reads.
    event.waitUntil(refresh.catch(() => undefined));
    event.respondWith((async () => {
      const cache = await caches.open(API_CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const fresh = await refresh;
        if (fresh) return fresh;
      } catch (_) {}
      return new Response(JSON.stringify({
        error: "offline",
        message: "This Bible chapter is not saved on this device yet. Connect briefly to load it, then save it for offline reading."
      }), {
        status: 503,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
      });
    })());
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const fresh = await fetchWithTimeout(request, 5000);
        if (fresh && fresh.ok) {
          await cache.put("./index.html", fresh.clone());
        }
        return fresh;
      } catch (_) {
        return (await cache.match("./index.html")) || (await cache.match("./"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const response = await fetchWithTimeout(request, 12000);
      if (response && response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (_) {
      return new Response("This item is not available offline.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
