const CACHE_NAME = 'starcup-helper-v3';

// 安裝時立刻啟用新的 Service Worker
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// 啟動時清除舊版快取，並立刻接管所有分頁
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// 網路優先（Network-First + no-cache），失敗才用快取
self.addEventListener('fetch', (event) => {
  // 只處理 GET 請求與同源檔案（避免干擾瀏覽器擴充功能或其他外部請求）
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        // 網路抓成功了，順手複製一份存進快取
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // 斷網或請求失敗時，才改讀快取
        return caches.match(event.request);
      })
  );
});
