/* Офлайн для читалки. Книга (book.json) і сама сторінка спершу беруться з мережі, щоб нова сцена з'являлась одразу,
   а без мережі — з кешу. Вертеп і бал лежать у кеші й оновлюються при наступному візиті. */
var CACHE = "komediia-v10";
var CORE = ["./", "index.html", "book.json", "vendor/vertep.js", "vendor/bal.js", "manifest.webmanifest", "icon.svg"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  var fresh = e.request.mode === "navigate" || /\/(book\.json|index\.html|komediia\.xml)?$/.test(u.pathname);
  if (fresh) {
    e.respondWith(fetch(e.request).then(function (r) {
      if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
      return r;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (m) { return m || caches.match("index.html"); });
    }));
  } else {
    e.respondWith(caches.match(e.request).then(function (m) {
      var net = fetch(e.request).then(function (r) {
        if (r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
        return r;
      });
      return m || net;
    }));
  }
});
