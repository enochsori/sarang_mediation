/* Push-only worker: no fetch handler, no offline caching of private QT data. */
/* global self, clients */
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) => event.waitUntil(clients.claim()));

self.addEventListener('push', (event) => {
  let message = {};
  try { message = event.data?.json() || {}; } catch { /* generic fallback */ }
  const href = typeof message.href === 'string' && /^\/(?:\?date=\d{4}-\d{2}-\d{2})?$/.test(message.href)
    ? message.href : '/';
  event.waitUntil(self.registration.showNotification(
    typeof message.title === 'string' ? message.title : '사랑 말씀묵상',
    {
      body: typeof message.body === 'string' ? message.body : '오늘도 말씀과 함께 하루를 보내세요.',
      icon: '/icon1',
      tag: typeof message.tag === 'string' ? message.tag : 'sarang-qt',
      data: { href },
    },
  ));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const href = event.notification.data?.href;
  const safeHref = typeof href === 'string' && /^\/(?:\?date=\d{4}-\d{2}-\d{2})?$/.test(href) ? href : '/';
  const url = new URL(safeHref, self.location.origin);
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const match = windows.find(client => {
      const current = new URL(client.url);
      return current.origin === url.origin && current.pathname === '/';
    });
    if (match) {
      try { const target = await match.navigate(url.href); if (target) { await target.focus(); return; } } catch { /* open a new window */ }
    }
    await clients.openWindow(url.href);
  })());
});
