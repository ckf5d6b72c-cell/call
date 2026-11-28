// старый сервис-воркер с GitHub Pages больше не нужен — снимаем себя
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
