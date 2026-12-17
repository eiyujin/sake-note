// Service Worker: アプリ本体をキャッシュしてオフラインでも開けるようにする。
// 本体はキャッシュをすぐ返しつつ裏で最新を取りに行く（次回起動で更新が反映される）。
// 他サイト（商品検索API など）へのリクエストには触れない。
const CACHE = 'osake-v2';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/app.js',
  'js/backup.js',
  'js/categories.js',
  'js/config.js',
  'js/db.js',
  'js/dom.js',
  'js/map.js',
  'js/model.js',
  'js/photo.js',
  'js/taste.js',
  'js/search/normalize.js',
  'js/search/search.js',
  'js/views/drinkDetail.js',
  'js/views/drinkForm.js',
  'js/views/list.js',
  'js/views/searchBox.js',
  'js/views/settings.js',
  'js/views/tastingFields.js',
  'js/views/tastingForm.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      // ブラウザの HTTP キャッシュ（GitHub Pages は10分）を通さず、新旧のファイルが混ざらないようにする
      const fresh = fetch(request, { cache: 'no-cache' })
        .then((res) => {
          if (res.ok) cache.put(request, res.clone());
          return res;
        })
        .catch(() => cached);
      if (cached) {
        event.waitUntil(fresh);
        return cached;
      }
      return fresh;
    }),
  );
});
