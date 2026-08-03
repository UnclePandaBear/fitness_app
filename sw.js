/* Service worker: makes the app open instantly and work with no signal.
 *
 * Strategy is deliberately split:
 *   - App shell (HTML/CSS/JS/icons): cache-first, so launching is instant and
 *     works on the Tube. A new deploy is picked up on the next launch.
 *   - /api/*: never cached, ever. Sync must always hit the network or one
 *     device would happily merge a stale snapshot back over fresh data.
 */

const VERSION = "mn-fitness-v1";
const SHELL = [
  "./",
  "./index.html",
  "./css/styles.css",
  "./js/recipes.js",
  "./js/workouts.js",
  "./js/game.js",
  "./js/store.js",
  "./js/sync.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(VERSION)
      /* One missing file would otherwise fail the whole install and leave the
         app with no offline support at all. */
      .then(cache => Promise.allSettled(SHELL.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;      // sync always goes to the network

  event.respondWith(
    caches.match(req).then(hit => {
      if (hit) {
        /* Serve the cached copy now, refresh it quietly for next time. */
        event.waitUntil(
          fetch(req).then(res => {
            if (res && res.ok) return caches.open(VERSION).then(c => c.put(req, res.clone()));
          }).catch(() => {})
        );
        return hit;
      }
      return fetch(req)
        .then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            event.waitUntil(caches.open(VERSION).then(c => c.put(req, copy)));
          }
          return res;
        })
        .catch(() => caches.match("./index.html"));   // offline navigation fallback
    })
  );
});
