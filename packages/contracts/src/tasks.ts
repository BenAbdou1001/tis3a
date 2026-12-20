/** Derived task state, first match wins: done → parked (its area has 0 points this week) → in_progress (≥ 1 session) → pending. */
export const TASK_STATES = ['done', 'parked', 'in_progress', 'pending'] as const
export type TaskState = (typeof TASK_STATES)[number]

/** One task. Response of GET /v1/tasks/list (oldest first), create and update. */
export interface TaskDto {
  id: string
  title: string
  notes: string | null
  areaId: string
  subCategoryId: string | null
  thisWeek: boolean
  isGoal: boolean
  /** ISO timestamp, `null` while open. */
  doneAt: string | null
  state: TaskState
}

/** Query of GET /v1/tasks/list; every filter is optional. `open=true` leaves out done tasks. */
export interface TaskListQuery {
  areaId?: string
  thisWeek?: boolean
  open?: boolean
}

/** Body of POST /v1/tasks/create. `subCategoryId` must belong to `areaId` (422 `tasks.areaMismatch`). */
export interface TaskCreateRequest {
  title: string
  notes?: string
  areaId: string
  subCategoryId?: string
  thisWeek?: boolean
  isGoal?: boolean
}

/**
 * Body of PUT /v1/tasks/update/:id; every key is optional. `null` clears `notes` or `subCategoryId`.
 * A new `areaId` without `subCategoryId` clears the sub-category. `done` sets or clears `doneAt`; reopening a task
 * (`done: false`) of an archived area answers 404 `tasks.notFound`.
 */
export interface TaskUpdateRequest {
  title?: string
  notes?: string | null
  areaId?: string
  subCategoryId?: string | null
  thisWeek?: boolean
  isGoal?: boolean
  done?: boolean
}
