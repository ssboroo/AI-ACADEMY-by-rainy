const files = ASSETS;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(files.filter((f) => f !== "/index.html")))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("rainy-") && k !== VERSION) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.mode === "navigate" && url.origin === location.origin) {
    event.respondWith(fetch(event.request).catch(() => caches.match("/")));
    return;
  }
  if (
    event.request.method === "GET" &&
    url.origin === location.origin &&
    files.includes(url.pathname)
  ) {
    event.respondWith(
      caches
        .open(VERSION)
        .then(
          async (c) => (await c.match(url.pathname)) || fetch(event.request),
        ),
    );
  }
});
