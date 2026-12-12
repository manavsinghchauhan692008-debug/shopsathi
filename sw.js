const CACHE_NAME = "shopsathi-v2.6.5-pwa";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./catalog.js",
  "./engine.js",
  "./app.js",
  "./phase2/phase2.css",
  "./phase2/phase2.js",
  "./phase2/phase2_plus.js",
  "./phase2/phase2_pro.js",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/studio/backpack.jpg",
  "./assets/studio/earbuds.jpg",
  "./assets/studio/jeans.jpg",
  "./assets/studio/kurta.jpg",
  "./assets/studio/laptop.jpg",
  "./assets/studio/mobile.jpg",
  "./assets/studio/sneakers.jpg",
  "./assets/studio/tshirt.jpg",
  "./assets/studio/watch.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      // Both demos share one site address, so only remove this demo's own old files
      Promise.all(keys.filter((k) => k.startsWith("shopsathi-") && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached || caches.match(event.request, { ignoreSearch: true }));
      return cached || networkFetch;
    })
  );
});
