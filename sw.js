/* Pocket AI Organizer — service worker (Day 2).
   Cache-first for the app shell so the app loads with no network after the
   first online visit (Requirement 2.2). No build step, no dependencies.
   Bump CACHE_NAME on Day 3/4 when the shell files change. */

var CACHE_NAME = 'pocket-ai-organizer-v2';
var SHELL = ['./', 'index.html', 'style.css', 'app.js', 'agent.js'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k !== CACHE_NAME;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return cached || fetch(event.request);
    })
  );
});
