// Yêu ơi – service worker: mở app nhanh và offline, dữ liệu vẫn lấy từ Supabase khi có mạng
const CACHE = 'yeu-oi-v11';
const SHELL = ['./', './index.html', './app.js', './config.js', './vendor/supabase.js', './manifest.webmanifest', './widget-loader.js', './icons/capy.png', './icons/cat.png', './icons/bunny.png', './icons/bear.png', './icons/dog.png', './icons/chick.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/\.mobileconfig$/i.test(u.pathname)) return; // để iOS tải hồ sơ trực tiếp
  if (u.origin === location.origin) {
    // Network first để luôn có bản mới, offline thì dùng bản đã lưu
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || /\/storage\/v1\/object\/public\//.test(u.pathname)) {
    // Font và ảnh: cache first
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(CACHE + '-media').then(x => x.put(e.request, c)); } return res; })));
  }
});
