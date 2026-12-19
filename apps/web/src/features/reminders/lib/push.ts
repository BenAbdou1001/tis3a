import type { PushSubscribeRequest } from '@tis3a/contracts'
import { env } from '@/shared/lib/env'

// Web push glue: what this browser offers, and its one subscription for the app (public/sw.js).

const SW_URL = '/sw.js'

/**
 * What reminders can use in this browser: push, with the notification permission it has; `ios-install` when iOS
 * Safari would offer push once the app is added to the Home Screen; `unsupported` leaves the in-app banner only.
 */
export type PushState = NotificationPermission | 'ios-install' | 'unsupported'

export function pushState(): PushState {
  if (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  ) {
    return Notification.permission
  }
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
  const installed =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true
  return ios && !installed ? 'ios-install' : 'unsupported'
}

const registration = () => navigator.serviceWorker.getRegistration(SW_URL)

// The worker posts notification actions to the API: it reads the API origin from its own URL.
const workerUrl = () => `${SW_URL}?api=${encodeURIComponent(env.VITE_API_URL)}`

/**
 * Moves an existing worker to the current URL (one registered before it carried `?api=`, or for another API), so its
 * notification actions reach the API without subscribing again. Does nothing without a worker.
 */
export async function refreshWorker(): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    return
  }
  const current = await registration()
  const script = current?.active?.scriptURL
  if (
    script &&
    new URL(script).search !== new URL(workerUrl(), script).search
  ) {
    await navigator.serviceWorker.register(workerUrl())
  }
}

/** Registers the service worker, subscribes (or reuses the subscription) and returns the body the API stores. */
export async function subscribePush(
  publicKey: string,
): Promise<PushSubscribeRequest> {
  await navigator.serviceWorker.register(workerUrl())
  const { pushManager } = await navigator.serviceWorker.ready
  const subscription =
    (await pushManager.getSubscription()) ??
    (await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: publicKey,
    }))
  const { endpoint, keys } = subscription.toJSON()
  if (!endpoint || !keys?.p256dh || !keys.auth) {
    throw new Error('Push subscription without keys')
  }
  return {
    kind: 'webpush',
    endpoint,
    keys: { p256dh: keys.p256dh, auth: keys.auth },
  }
}

/** This browser's subscription endpoint, or `null` when it has none. */
export async function currentPushEndpoint(): Promise<string | null> {
  const subscription = await (
    await registration()
  )?.pushManager.getSubscription()
  return subscription?.endpoint ?? null
}

export async function dropPush(): Promise<void> {
  const subscription = await (
    await registration()
  )?.pushManager.getSubscription()
  await subscription?.unsubscribe()
}
