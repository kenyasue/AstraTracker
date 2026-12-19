// The build step supplies the version and complete list of static files.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(urls.map((url) => new Request(url, { cache: "reload" }))),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("astra-shell-") && key !== version)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request,
    u = new URL(req.url);
  if (
    req.method !== "GET" ||
    u.origin !== self.location.origin ||
    !urls.includes(u.pathname)
  )
    return;
  if (u.pathname === "/" && req.mode !== "navigate") return;
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(u.pathname)) || fetch(req)),
  );
});
