import type { Block, TimerTargetMinutes } from './shared.js'

export const SESSION_SOURCES = ['timer', 'manual'] as const
export type SessionSource = (typeof SESSION_SOURCES)[number]

/** One logged session. Response of GET /v1/sessions/list (oldest first), create and restore. */
export interface SessionDto {
  id: string
  areaId: string
  /** Archived areas keep their name here; `null` only when the area cannot be found. */
  areaName: string | null
  subCategoryId: string | null
  subCategoryName: string | null
  /** `null` when no task was picked or the task was deleted. */
  taskId: string | null
  taskTitle: string | null
  /** The local `YYYY-MM-DD` the session started on. */
  date: string
  /** Minutes since local midnight. */
  startMinute: number
  minutes: number
  /** ISO timestamp of the start. */
  startedAt: string
  /** The block holding the start, or the last block before it (a start in a prayer gap). */
  block: Block
  source: SessionSource
}

/**
 * Body of POST /v1/sessions/create (source `manual`). `minutes` 1–1440 and the session ends by midnight.
 * `date` is today or an earlier day of the current week, at most 7 days back (422 `sessions.outOfWindow`); it must
 * not end after now (422 `sessions.inFuture`) nor overlap another session (422 `sessions.overlap`, the other session in
 * `metadata.session`). An unknown area, sub-category or task: 404 `sessions.notFound`.
 */
export interface SessionCreateRequest {
  areaId: string
  subCategoryId?: string
  taskId?: string
  date: string
  startMinute: number
  minutes: number
}

/** Query of GET /v1/sessions/list: local dates, both included, at most 42 days. */
export interface SessionListQuery {
  from: string
  to: string
}

/** `metadata` of 422 `sessions.overlap`: the session in the way. */
export interface SessionOverlapMetadata {
  session: { id: string; date: string; startMinute: number; minutes: number }
}

/**
 * The running timer. Response of GET /v1/sessions/timer (`null` without one), start, pause, resume and restore.
 * Elapsed seconds = (`pausedAt` ?? `serverNow`) − `startedAt` − `pausedSeconds`; client ticks never count.
 */
export interface TimerDto {
  areaId: string
  subCategoryId: string | null
  taskId: string | null
  /** The block the timer started in; the saved session is filed under it. */
  block: Block
  /** ISO timestamp. */
  startedAt: string
  /** `null` = open (counts up). */
  targetMinutes: TimerTargetMinutes | null
  /** ISO timestamp while paused, else `null`. */
  pausedAt: string | null
  pausedSeconds: number
  /** "This session only": picked without touching the plan. */
  oneOff: boolean
  /** ISO timestamp of the server clock when answering, to offset the client clock. */
  serverNow: string
}

/**
 * Body of POST /v1/sessions/timer/start (30/min). Refused while a timer runs (409 `sessions.timerRunning`); an unknown
 * area, sub-category or task: 404 `sessions.notFound`.
 */
export interface TimerStartRequest {
  areaId: string
  subCategoryId?: string
  taskId?: string
  targetMinutes?: TimerTargetMinutes
  oneOff?: boolean
}

/** Body of PUT /v1/sessions/timer/task: picks, changes or (`null`) clears the task; the time goes on. Unknown task: 404 `sessions.notFound`. */
export interface TimerTaskRequest {
  taskId: string | null
}

/**
 * Response of POST /v1/sessions/timer/stop. Under `MIN_SESSION_SECONDS` nothing is saved and the timer can be brought
 * back for 5 s with `restoreToken`; else the session is saved (source `timer`) and `askFinishTask` says whether to ask
 * if its open task is finished. A stop overlapping another session is refused (422 `sessions.overlap`) and the timer
 * keeps running. Without a timer: 404 `sessions.noTimer` (also for pause, resume and restore).
 */
export type TimerStopResponse =
  { discarded: true; restoreToken: string } | { discarded: false; session: SessionDto; askFinishTask: boolean }

/** Body of POST /v1/sessions/timer/restore: brings back, with its original start, a timer discarded under 5 s ago. */
export interface TimerRestoreRequest {
  restoreToken: string
}

/** What a reminder sent while the timer runs lets the user do in one tap. */
export const TIMER_ACTIONS = ['pause', 'stop'] as const
export type TimerAction = (typeof TIMER_ACTIONS)[number]

/**
 * Body of POST /v1/sessions/timer/action (public, the token authenticates): performs the token's action on its owner's
 * timer and answers 204. A token lives 5 minutes and works once; an unknown, used or expired one, or one whose timer
 * is gone, is refused (401 `sessions.actionTokenInvalid`). A stop follows the timer/stop rules (under 300 s discarded).
 */
export interface TimerActionRequest {
  token: string
}
