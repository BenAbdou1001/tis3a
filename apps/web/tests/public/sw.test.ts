import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

type Listener = (event: FakeEvent) => void
interface FakeEvent {
  data?: { json: () => unknown }
  action?: string
  notification?: {
    close: () => void
    data?: { url?: string; actionTokens?: Record<string, string> }
  }
  waitUntil: (work: Promise<unknown>) => void
}
interface OpenPage {
  focus: () => Promise<void>
  navigate: (url: string) => Promise<void>
}

const ORIGIN = 'http://localhost:3000'
const API = 'http://localhost:4000'
const source = readFileSync(resolve(__dirname, '../../public/sw.js'), 'utf8')

// Runs the real public/sw.js against a fake service-worker global, as the browser would load it.
function loadWorker(openPages: OpenPage[] = []) {
  const listeners = new Map<string, Listener>()
  const self = {
    location: {
      origin: ORIGIN,
      href: `${ORIGIN}/sw.js?api=${encodeURIComponent(API)}`,
    },
    addEventListener: (type: string, listener: Listener) =>
      listeners.set(type, listener),
    registration: { showNotification: vi.fn(() => Promise.resolve()) },
    clients: {
      claim: vi.fn(() => Promise.resolve()),
      matchAll: vi.fn(() => Promise.resolve(openPages)),
      openWindow: vi.fn(() => Promise.resolve(null)),
    },
  }
  const fetch = vi.fn(() =>
    Promise.resolve(new Response(null, { status: 204 })),
  )
  // The worker script runs with `self`, `fetch` (and URL) as its globals, as in the browser.
  runInNewContext(source, { self, fetch, URL })

  async function dispatch(type: string, event: Omit<FakeEvent, 'waitUntil'>) {
    let work: Promise<unknown> = Promise.resolve()
    listeners.get(type)?.({
      ...event,
      waitUntil: (promise) => {
        work = promise
      },
    })
    await work
  }
  return { self, fetch, dispatch }
}

const click = (url?: string) => ({
  notification: {
    close: vi.fn(),
    data: url === undefined ? undefined : { url },
  },
})

describe('sw.js', () => {
  it('shows the pushed reminder with the brand icon, right to left, and keeps its link', async () => {
    const { self, dispatch } = loadWorker()
    await dispatch('push', {
      data: {
        json: () => ({ title: 'العصر', body: 'العصر 14:22', url: '/today' }),
      },
    })
    expect(self.registration.showNotification).toHaveBeenCalledWith('العصر', {
      body: 'العصر 14:22',
      icon: '/brand/tis3a-app-icon-ink-192.png',
      badge: '/brand/tis3a-ring-favicon.svg',
      lang: 'ar',
      dir: 'rtl',
      data: { url: '/today', actionTokens: {} },
      actions: [],
    })
  })

  it('offers Pause and Stop while the timer runs', async () => {
    const { self, dispatch } = loadWorker()
    await dispatch('push', {
      data: {
        json: () => ({
          title: 'العصر',
          body: 'العصر 14:22',
          url: '/today',
          actions: ['pause', 'stop'],
          actionTokens: { pause: 'tp', stop: 'ts' },
        }),
      },
    })
    expect(self.registration.showNotification).toHaveBeenCalledWith(
      'العصر',
      expect.objectContaining({
        actions: [
          { action: 'pause', title: 'إيقاف مؤقت' },
          { action: 'stop', title: 'إيقاف' },
        ],
        data: { url: '/today', actionTokens: { pause: 'tp', stop: 'ts' } },
      }),
    )
  })

  it('posts the action token without cookies and opens nothing', async () => {
    const { self, fetch, dispatch } = loadWorker()
    const event = {
      action: 'stop',
      notification: {
        close: vi.fn(),
        data: { url: '/today', actionTokens: { pause: 'tp', stop: 'ts' } },
      },
    }
    await dispatch('notificationclick', event)
    expect(event.notification.close).toHaveBeenCalled()
    expect(fetch).toHaveBeenCalledWith(`${API}/v1/sessions/timer/action`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: 'ts' }),
      credentials: 'omit',
    })
    expect(self.clients.openWindow).not.toHaveBeenCalled()
  })

  it('opens Today when a reminder is clicked and no page is open', async () => {
    const { self, dispatch } = loadWorker()
    const event = click('/today')
    await dispatch('notificationclick', event)
    expect(event.notification.close).toHaveBeenCalled()
    expect(self.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/today`)
  })

  it('focuses an open page and moves it to Today', async () => {
    const page = {
      focus: vi.fn(() => Promise.resolve()),
      navigate: vi.fn(() => Promise.resolve()),
    }
    const { self, dispatch } = loadWorker([page])
    await dispatch('notificationclick', click())
    expect(page.focus).toHaveBeenCalled()
    expect(page.navigate).toHaveBeenCalledWith(`${ORIGIN}/today`)
    expect(self.clients.openWindow).not.toHaveBeenCalled()
  })

  it('never opens another site from a notification link', async () => {
    const { self, dispatch } = loadWorker()
    await dispatch('notificationclick', click('https://evil.example/phish'))
    expect(self.clients.openWindow).toHaveBeenCalledWith(`${ORIGIN}/today`)
  })

  it('takes control of open pages when it activates', async () => {
    const { self, dispatch } = loadWorker()
    await dispatch('activate', {})
    expect(self.clients.claim).toHaveBeenCalled()
  })
})
