import type { HabitDto } from './habits.js'
import type { Block } from './shared.js'
import type { TaskDto } from './tasks.js'

/** `quiet` closes the day; `share` closes it and goes on to the share image. */
export const CLOSE_MODES = ['quiet', 'share'] as const
export type CloseMode = (typeof CLOSE_MODES)[number]

/** Cells of the day grid: one per 30 minutes from local midnight. */
export const CLOSE_CELLS = 48

/**
 * A closed day. It can be undone (POST /v1/closes/undo/:id) until `locksAt`, the next Fajr; after that 409
 * `closes.locked`.
 */
export interface CloseDto {
  id: string
  /** `YYYY-MM-DD`. */
  date: string
  mode: CloseMode
  note: string | null
  /** ISO timestamp. */
  closedAt: string
  /** ISO timestamp: the Fajr after the closed day. */
  locksAt: string
}

/**
 * Response of GET /v1/closes/preview/:date. A day can be previewed and closed from its Isha to the next Fajr: before
 * 422 `closes.tooEarly`, after 409 `closes.locked`.
 */
export interface ClosePreviewDto {
  /** `YYYY-MM-DD`. */
  date: string
  sessionCount: number
  minutes: number
  /** Active habits with their status on that day. */
  habits: HabitDto[]
  /** Open tasks with a session that day. */
  unfinishedTasks: TaskDto[]
  /** `CLOSE_CELLS` cells from local midnight: the area of the session filling each one, else `null`. */
  cells: (string | null)[]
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
