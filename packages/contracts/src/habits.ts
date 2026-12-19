import type { Block, HabitMinutes, Swatch } from './shared.js'

/** Today's state of a habit: `missed` is after the window and not done, still checkable (recorded late). */
export const HABIT_STATUSES = ['upcoming', 'now', 'done', 'late', 'missed'] as const
export type HabitStatus = (typeof HABIT_STATUSES)[number]

/**
 * Today's window of a habit in local `HH:MM`. In a `before_*` block it ends at the prayer, otherwise it starts with the
 * block; never longer than the block. `moved`: the habit's block does not exist today, `block` is the nearest one used.
 */
export interface HabitWindowDto {
  block: Block
  start: string
  end: string
  moved: boolean
}

/**
 * One active habit with today's window and status. Response of GET /v1/habits/list (by position), create, update and
 * POST/DELETE /v1/habits/check/:id.
 */
export interface HabitDto {
  id: string
  name: string
  swatch: Swatch
  block: Block
  minutes: HabitMinutes
  position: number
  window: HabitWindowDto
  status: HabitStatus
}

/** Body of POST /v1/habits/create (422 `request.validation` for any other length). Without `swatch`: `violet`. */
export interface HabitCreateRequest {
  name: string
  swatch?: Swatch
  block: Block
  minutes: HabitMinutes
}

/** Body of PUT /v1/habits/update/:id; every key is optional. 404 `habits.notFound` for an archived or foreign habit. */
export type HabitUpdateRequest = Partial<HabitCreateRequest>
