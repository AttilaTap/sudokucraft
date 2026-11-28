// Offline support for the installed app.
//
// Everything is NETWORK FIRST: when online the phone always gets the newest files, and the
// cache is only a fallback for when there is no connection. (An earlier cache-first version
// kept serving an outdated puzzle worker after an update — never again.)
//
// Bump VERSION whenever this file's behaviour changes: the new worker then deletes every
// older cache on activation.
const VERSION = "v3";
const CACHE = `sudokucraft-${VERSION}`;
const SHELL = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // pages are cached per path (ignoring ?query), everything else per full URL
  const key = req.mode === "navigate" ? url.pathname : req;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(key, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(key).then((hit) => hit || (req.mode === "navigate" ? caches.match("/") : Response.error())),
      ),
  );
});
