import type { Prayer, ReminderLeadMinutes } from './shared.js'

/**
 * Response of GET /v1/reminders/due (`data` is `null` when nothing is due): the prayer whose reminder time has come
 * and which has not started yet. `at` is the prayer's UTC instant; `minutesTo` the whole minutes left, rounded up.
 */
export interface ReminderDueDto {
  prayer: Prayer
  at: string
  minutesTo: number
}

/** Response of GET and PUT /v1/reminders/settings. Off by default, all five prayers on, 15 minutes early. */
export interface ReminderSettingsDto {
  enabled: boolean
  prayers: Record<Prayer, boolean>
  leadMinutes: ReminderLeadMinutes
}

/** Body of PUT /v1/reminders/settings: every key is optional; `prayers` may name only the prayers that change. */
export interface ReminderSettingsUpdateRequest {
  enabled?: boolean
  prayers?: Partial<Record<Prayer, boolean>>
  leadMinutes?: ReminderLeadMinutes
}

/** Body of POST /v1/reminders/subscriptions: a browser subscription or an Expo device token. */
export type PushSubscribeRequest =
  { kind: 'webpush'; endpoint: string; keys: { p256dh: string; auth: string } } | { kind: 'expo'; token: string }

/** Body of DELETE /v1/reminders/subscriptions: the web push endpoint or the Expo token. */
export interface PushUnsubscribeRequest {
  endpoint: string
}

/** Response of GET /v1/reminders/vapid-key: what `PushManager.subscribe` needs. */
export interface VapidKeyDto {
  publicKey: string
}
