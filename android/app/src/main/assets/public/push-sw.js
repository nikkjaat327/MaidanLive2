/* MaidanLive Web Push & Notification Click Handler */
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'MaidanLive', body: event.data.text() };
  }

  const data = payload.data && typeof payload.data === 'object' ? payload.data : {};
  const targetUrl =
    (typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') && data.url) ||
    (typeof payload.url === 'string' && payload.url.startsWith('/') && !payload.url.startsWith('//') && payload.url) ||
    '/';

  const title = payload.title || 'MaidanLive';
  const options = {
    body: payload.body || 'Tap to view updates on MaidanLive.',
    icon: payload.icon || data.senderAvatar || '/pwa-192x192.png',
    badge: payload.badge || '/favicon-64.png',
    tag: payload.tag || (data.conversationId ? `dm-${data.conversationId}` : 'maidanlive-push'),
    renotify: true,
    timestamp: typeof payload.timestamp === 'number' ? payload.timestamp : Date.now(),
    data: {
      url: targetUrl,
      conversationId: data.conversationId || '',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawPath = (event.notification.data && event.notification.data.url) || '/';
  const targetPath =
    typeof rawPath === 'string' && rawPath.startsWith('/') && !rawPath.startsWith('//')
      ? rawPath
      : '/';
  const fullUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          try {
            client.postMessage({ type: 'maidanlive:push-navigate', url: targetPath });
          } catch {
            // Ignore postMessage failure
          }
          if ('navigate' in client && client.url !== fullUrl) {
            return client.navigate(fullUrl).catch(() => client);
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
