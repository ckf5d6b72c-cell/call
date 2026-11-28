// Созвон: пуши о звонках и заявках + быстрый запуск. Страницу всегда берём из сети, кэш — только если сети нет.
const C = 'sosacall-v1';
const FILES = ['./', 'index.html', 'mqtt.min.js', 'rubik-cyr.woff2', 'rubik-lat.woff2', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  const open = async (title, opt) => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const visible = wins.some(w => w.visibilityState === 'visible');
    wins.forEach(w => w.postMessage({ push: d }));
    await self.registration.showNotification(title, { icon: 'icon-192.png', badge: 'icon-192.png', lang: 'ru', ...opt });
    // приложение и так открыто — уведомление не нужно, но iOS требует его показать; сразу убираем
    if (visible && d.type !== 'missed') (await self.registration.getNotifications({ tag: opt.tag })).forEach(n => n.close());
  };
  if (d.type === 'ring') e.waitUntil(open(`${d.from} звонит`, { body: 'Нажми, чтобы ответить', tag: 'call-' + d.room, requireInteraction: true, renotify: true, vibrate: [400, 200, 400, 200, 400], data: d }));
  else if (d.type === 'missed') e.waitUntil(open(`Пропущенный от ${d.from}`, { body: 'Нажми, чтобы перезвонить', tag: 'call-' + d.room, data: d }));
  else if (d.type === 'friend') e.waitUntil(open(`${d.from} хочет в контакты`, { body: 'Открой Созвон, чтобы принять', tag: 'friend-' + d.from, data: d }));
  else e.waitUntil(open('Созвон', { body: 'Уведомления работают', tag: 'test', data: d }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  const q = d.type === 'ring' ? `?ring=${encodeURIComponent(d.room)}&from=${encodeURIComponent(d.from)}` : d.type === 'missed' ? `?callback=${encodeURIComponent(d.from)}` : '';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = wins.find(x => new URL(x.url).pathname.startsWith(new URL(self.registration.scope).pathname));
    if (w) { w.postMessage({ click: d }); return w.focus(); }
    return self.clients.openWindow(new URL(q || './', self.registration.scope).href);
  })());
});
