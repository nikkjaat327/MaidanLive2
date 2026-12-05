/* MaidanLive Web Push & Notification Click Handler */
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'MaidanLive', body: event.data.text() };
  }

  const title = payload.title || 'MaidanLive Update';
  const options = {
    body: payload.body || 'Tap to view live match updates on MaidanLive.',
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/favicon-64.png',
    tag: payload.tag || 'maidanlive-push',
    renotify: true,
    data: {
      url: payload.url || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetPath = (event.notification.data && event.notification.data.url) || '/';
  const fullUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client && client.url !== fullUrl) {
            return client.navigate(fullUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(fullUrl);
      }
      return undefined;
    })
  );
});
