// tis3a service worker (W1.7): shows the prayer reminders the API pushes and opens Today when one is clicked.
// No caching: the app needs the network for every page.

const TODAY = '/today'

self.addEventListener('activate', (event) => {
  // Pages already open are controlled at once, so a click can move them to Today.
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  const payload = event.data ? event.data.json() : {}
  event.waitUntil(
    self.registration.showNotification(payload.title ?? '', {
      body: payload.body ?? '',
      icon: '/brand/tis3a-app-icon-ink-192.png',
      badge: '/brand/tis3a-ring-favicon.svg',
      lang: 'ar',
      dir: 'rtl',
      data: { url: payload.url ?? TODAY },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Only a page of this app opens; anything else falls back to Today.
  const target = new URL(
    event.notification.data?.url ?? TODAY,
    self.location.origin,
  )
  const url =
    target.origin === self.location.origin
      ? target.href
      : new URL(TODAY, self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async (windows) => {
      const open = windows[0]
      if (!open) {
        return self.clients.openWindow(url)
      }
      await open.focus()
      return open.navigate(url)
    }),
  )
})
