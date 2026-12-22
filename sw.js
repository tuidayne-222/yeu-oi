// Yêu ơi – service worker: mở app nhanh và offline, dữ liệu vẫn lấy từ Supabase khi có mạng.
// Chỉ quản lý cache tên 'yeu-oi-*' để không ảnh hưởng app khác trên cùng tuidayne-222.github.io.
const CACHE = 'yeu-oi-v30';
const MEDIA = 'yeu-oi-media'; // ảnh và font: giữ qua các lần cập nhật
const SHELL = ['./', './index.html', './app.js', './fx-home.js', './fx-lists.js', './fx-closet.js', './fx-games.js', './config.js', './vendor/supabase.js', './manifest.webmanifest', './widget-loader.js', './icons/snake.png', './icons/dragon.png', './icons/v/snake.jpg', './icons/v/dragon.jpg', './icons/snake-cut.png', './icons/dragon-cut.png', './icons/capy.png', './icons/cat.png', './icons/bunny.png', './icons/bear.png', './icons/dog.png', './icons/chick.png',
  './icons/m-snake.png', './icons/m-dragon.png', './icons/m-capy.png', './icons/m-cat.png', './icons/m-bunny.png', './icons/m-bear.png', './icons/m-dog.png', './icons/m-chick.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  // Chỉ xoá cache cũ của chính Yêu ơi; không đụng cache của app khác cùng tên miền (vd. Đại Gia)
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('yeu-oi-') && k !== CACHE && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/\.mobileconfig$/i.test(u.pathname)) return; // để iOS tải hồ sơ trực tiếp
  if (/\.mp4$/i.test(u.pathname)) return; // video màn chào: để trình duyệt tự tải (iOS cần trả lời theo từng đoạn)
  if (u.origin === location.origin) {
    // Network first để luôn có bản mới, offline thì dùng bản đã lưu.
    // cache:'no-cache' bắt trình duyệt hỏi lại GitHub Pages, tránh bộ nhớ HTTP 10 phút (max-age=600) trả bản cũ.
    const req = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(e.request, { cache: 'no-cache' });
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || /\/storage\/v1\/object\/public\//.test(u.pathname)) {
    // Font và ảnh: cache first
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(MEDIA).then(x => x.put(e.request, c)); } return res; })));
  }
});

// ---------- Thông báo đẩy: tin nhắn mới ----------
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Yêu ơi', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || 'yeu', renotify: true,
    data: { url: d.url || './#loi-nhan' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) { try { c.navigate(url); } catch (x) {} return c.focus(); } }
    return clients.openWindow(url);
  }));
});
