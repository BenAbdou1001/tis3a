import type { Block, HabitMinutes, Swatch } from './shared.js'

/**
 * Query of POST/DELETE /v1/habits/check/:id. Without `date`, today; yesterday too until today's Isha, while it can still be
 * closed (recorded late). Any other day: 422 `habits.notToday`.
 */
export interface HabitCheckQuery {
  /** `YYYY-MM-DD`. */
  date?: string
}

/**
 * Today's state of a habit: `missed` is after the window and not done, still checkable (recorded late). `tomorrow`: added
 * after its time had passed today, so it begins tomorrow; checkable today, never missed.
 */
export const HABIT_STATUSES = ['upcoming', 'now', 'done', 'late', 'missed', 'tomorrow'] as const
export type HabitStatus = (typeof HABIT_STATUSES)[number]

/** A day of this week on a habit: `rest` is the one forgiven miss of the week, `none` a day before the habit existed. */
export const HABIT_WEEK_STATES = ['done', 'late', 'missed', 'rest', 'ahead', 'today', 'none'] as const
export type HabitWeekState = (typeof HABIT_WEEK_STATES)[number]

/**
 * Forgiving streak (domain-rules: Habits). Walking back from today, the latest miss of each week is forgiven (a rest day, which
 * adds nothing); an earlier miss in the same week ends the streak. Today not done yet is not a miss. `consistency`: done
 * days ÷ days since the first check-off (0…1; 0 without one).
 */
export interface HabitStreakDto {
  current: number
  best: number
  restDayUsedThisWeek: boolean
  consistency: number
}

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
 * One active habit with today's window, status, streak, this week's 7 days (from the user's week start) and `slipping`
 * (3 or more late check-offs in the last 7 days). Response of GET /v1/habits/list (by position), create, update and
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
  streak: HabitStreakDto
  week: { date: string; state: HabitWeekState }[]
  slipping: boolean
}

/**
 * One day of GET /v1/habits/history/:id: 365 days, oldest first, ending today. `streakAtDate` is the streak as of that
 * day; `forgiven` marks a rest day. Days before the habit existed are not done, streak 0. 404 `habits.notFound` for an
 * archived or foreign habit.
 */
export interface HabitHistoryDayDto {
  date: string
  done: boolean
  late: boolean
  streakAtDate: number
  forgiven: boolean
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
