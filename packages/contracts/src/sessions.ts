import type { Block } from './shared.js'

export const SESSION_SOURCES = ['timer', 'manual'] as const
export type SessionSource = (typeof SESSION_SOURCES)[number]

/** One logged session. Response of GET /v1/sessions/list (oldest first), create and restore. */
export interface SessionDto {
  id: string
  areaId: string
  /** `null` once the area is archived. */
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
