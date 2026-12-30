/* PRYNCE BIBLE service worker v7.
 * Offline-first app shell plus stale-while-revalidate Bible JSON.
 * Large complete Bible downloads remain in IndexedDB; never duplicate them here.
 * Only PRYNCE-owned cache namespaces are changed or removed.
 */
const SHELL_CACHE = "prynce-bible-shell-v7";
const API_CACHE = "prynce-bible-api-v2";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./easy-mode.css",
  "./home-experience.css",
  "./app.js",
  "./global-editions.js",
  "./edition-catalog.js",
  "./faith-workspace.js",
  "./rooted-inspired.js",
  "./study-tools.js",
  "./inspiration.js",
  "./easy-mode.js",
  "./home-experience.js",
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
    event.respondWith((async () => {
      const cache = await caches.open(API_CACHE);
      const cached = await cache.match(request);

      // Return cached chapters immediately on repeat visits, while refreshing
      // them in the background so a slow connection does not block reading.
      const refresh = fetchWithTimeout(request, 12000).then(response => {
        if (response && response.ok) {
          event.waitUntil(cache.put(request, response.clone()));
        }
        return response;
      });

      if (cached) {
        event.waitUntil(refresh.catch(() => undefined));
        return cached;
      }

      try {
        const fresh = await refresh;
        if (fresh) return fresh;
      } catch (_) {
        // Fall through to a clear offline response when no cached copy exists.
      }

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
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetchWithTimeout(request, 12000);
      if (response && response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return new Response("This item is not available offline.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
