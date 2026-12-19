// tis3a service worker (W1.7, W2.7): shows the prayer reminders the API pushes and opens Today when one is clicked.
// While a timer runs a reminder also offers Pause and Stop: one tap posts the action's token to the API.
// No caching: the app needs the network for every page.

const TODAY = '/today'
// The API origin, given in the registration URL (`/sw.js?api=…`): the worker has no build-time env.
const API = new URL(self.location.href).searchParams.get('api')
// The worker cannot import the app's catalogue (src/shared/i18n/ar.ts): the issue's button titles, kept here.
const ACTION_TITLES = { pause: 'إيقاف مؤقت', stop: 'إيقاف' }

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
      data: {
        url: payload.url ?? TODAY,
        actionTokens: payload.actionTokens ?? {},
      },
      actions: (payload.actions ?? [])
        .filter((action) => ACTION_TITLES[action])
        .map((action) => ({ action, title: ACTION_TITLES[action] })),
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const token = event.action
    ? event.notification.data?.actionTokens?.[event.action]
    : undefined
  if (token && API) {
    // The token authenticates (A2.9): no cookies, so no CSRF header is needed. Nothing opens.
    event.waitUntil(
      fetch(new URL('/v1/sessions/timer/action', API).href, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token }),
        credentials: 'omit',
      }).catch(() => undefined),
    )
    return
  }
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
