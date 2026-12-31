/* Lal Bus service worker: makes the timetable work with no signal.
   - Same-origin files (page, styles, script, bus data): network first, cached copy when offline.
     Bus data served from the cache carries an "x-lalbus-cached" header with the time it was saved,
     so the page can say how old it is.
   - Fonts and the map library: cached after first use.
   - Map tiles are not cached (the map needs a connection).
   Bump VERSION when the list of shell files changes. */
const VERSION = "lalbus-v9";
const SHELL = [
  "./",
  "./index.html",
  "./css/style.css?v=10",
  "./js/app.js?v=12",
  "./data/buses.json",
  "./contribute.html",
  "./js/contribute.js?v=10",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/favicon-32.png",
];
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // cache: "reload" skips the browser's HTTP cache, so we never store a stale page
    await Promise.all(SHELL.map(async (url) => {
      const response = await fetch(new Request(url, { cache: "reload" }));
      if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
      await put(cache, url, response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/** Store a copy, stamped with when it was saved. */
async function put(cache, request, response) {
  const headers = new Headers(response.headers);
  headers.set("x-lalbus-saved", new Date().toISOString());
  const body = await response.clone().blob();
  await cache.put(request, new Response(body, { status: response.status, statusText: response.statusText, headers }));
}

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    // always revalidate with the server so online users get the latest timetable
    const fresh = request.mode === "navigate"
      ? new Request(request.url, { cache: "no-cache", credentials: "same-origin" })
      : new Request(request, { cache: "no-cache" });
    const response = await Promise.race([
      fetch(fresh),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT_MS)),
    ]);
    if (response.ok) await put(cache, request, response);
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: request.mode === "navigate" });
    if (!cached) throw err;
    const headers = new Headers(cached.headers);
    headers.set("x-lalbus-cached", cached.headers.get("x-lalbus-saved") || "unknown");
    return new Response(await cached.blob(), { status: cached.status, statusText: cached.statusText, headers });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(request));
  } else if (/fonts\.(googleapis|gstatic)\.com$|^unpkg\.com$/.test(url.hostname)) {
    event.respondWith(cacheFirst(request));
  }
  // anything else (map tiles, Google Maps links) goes straight to the network
});
