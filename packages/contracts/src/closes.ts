import type { DayPrayerDto } from './days.js'
import type { HabitDto } from './habits.js'
import type { Block } from './shared.js'
import type { TaskDto } from './tasks.js'

/** `quiet` closes the day; `share` closes it and goes on to the share image. */
export const CLOSE_MODES = ['quiet', 'share'] as const
export type CloseMode = (typeof CLOSE_MODES)[number]

/**
 * A closed day. It can be undone (POST /v1/closes/undo/:id) until `locksAt`, the next day's Isha; after
 * that 409 `closes.locked`.
 */
export interface CloseDto {
  id: string
  /** `YYYY-MM-DD`. */
  date: string
  mode: CloseMode
  note: string | null
  /** ISO timestamp. */
  closedAt: string
  /** ISO timestamp: Isha of the day after the closed one. */
  locksAt: string
}

/**
 * Response of GET /v1/closes/preview/:date. A day can be previewed and closed from its Isha to the next day's Isha:
 * before 422 `closes.tooEarly`, after 409 `closes.locked`.
 */
export interface ClosePreviewDto {
  /** `YYYY-MM-DD`. */
  date: string
  sessionCount: number
  minutes: number
  prayers: DayPrayerDto[]
  /** The day's sessions, oldest first; `startMinute` from local midnight. */
  sessions: { areaId: string; startMinute: number; minutes: number }[]
  /** Active habits that had begun that day, with their status on it. */
  habits: HabitDto[]
  /** Open tasks with a session that day. */
  unfinishedTasks: TaskDto[]
  /** The first focus block of the next day, its area and next task from that week's plan (arrange mode only). */
  tomorrow: { block: Block; startMinute: number; areaId: string | null; task: TaskDto | null } | null
  /** The longest current habit streak and the habit behind it; `null` without one. */
  streak: { habitId: string; habitName: string; days: number } | null
  /** The day's close when it is already closed. */
  close: CloseDto | null
}

/**
 * Body of POST /v1/closes/create (201 `CloseDto`). One close per day: 409 `closes.alreadyClosed`; the window rules of
 * the preview apply.
 */
export interface CloseCreateRequest {
  /** `YYYY-MM-DD`. */
  date: string
  /** At most `CLOSE_NOTE_MAX` characters. */
  note?: string
  mode: CloseMode
}

/** Story 9:16 (1080×1920) or Post 3:4 (1080×1440). */
export const SHARE_FORMATS = ['story', 'post'] as const
export type ShareFormat = (typeof SHARE_FORMATS)[number]

/** Minutes a share link stays valid. */
export const SHARE_LINK_MINUTES = 15

/**
 * Body of POST /v1/closes/share/:id. The image is rendered in the background; the request waits up to 2 s. A failed
 * render answers 503 `render.failed` (retry with a new request).
 */
export interface ShareRequest {
  format: ShareFormat
}

/**
 * Response of POST /v1/closes/share/:id. `ready`: `url` is a signed link (`/v1/share/<token>.png` on the API origin)
 * valid until `expiresAt`; `pending`: send the same request again to poll.
 */
export type ShareDto = { status: 'ready'; url: string; expiresAt: string } | { status: 'pending' }
