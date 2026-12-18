import type { DayPrayerDto } from './days.js'
import type { PlanDto } from './plans.js'
import type { SessionDto } from './sessions.js'
import type { TaskDto } from './tasks.js'

/**
 * One area of the week. Plan areas come first, in plan order: `points` are the plan's current points; `plannedMinutes`
 * averages the planned minutes of the points in force on each day (rebalances included); `tasks` are the area's open
 * tasks and the ones done during the week. Then every other area with a task done during the week (with or without a
 * plan): `points` and `plannedMinutes` 0, `tasks` only those done tasks. Tasks are oldest first, each with its derived
 * state. `expanded` is `true` when the area holds an open goal task.
 */
export interface WeekAreaDto {
  areaId: string
  points: number
  plannedMinutes: number
  loggedMinutes: number
  expanded: boolean
  tasks: TaskDto[]
}

/** One day of the week's time log. */
export interface WeekDayDto {
  /** `YYYY-MM-DD`. */
  date: string
  prayers: DayPrayerDto[]
  /** Oldest first. */
  sessions: SessionDto[]
}

/** The time grid in minutes since local midnight: the earliest Fajr of the week − 60, floored to the hour (≥ 0), to 24:00. */
export interface WeekGridRangeDto {
  startMinute: number
  endMinute: number
}

/**
 * Response of GET /v1/weeks/get/:weekStart: everything the Week page renders, for a past, the current or the next week.
 * Reading never creates data. `plan` is `null` without a plan (then `areas` holds only areas with tasks done that week). Elapsed days are the week's days
 * up to today (7 for a past week, 0 for next week); active days are elapsed days with at least one session, so future
 * days never count as inactive. `weekStart` not on the user's week-start day, or after next week: 422 `plans.weekInvalid`.
 * Without a saved location: 422 `users.settingsIncomplete`.
 */
export interface WeekDto {
  /** `YYYY-MM-DD`. */
  weekStart: string
  isCurrent: boolean
  isPast: boolean
  plan: PlanDto | null
  /** The user's weekly target. */
  targetMinutes: number
  loggedMinutes: number
  sessionsCount: number
  activeDays: number
  elapsedDays: number
  /** Plan areas in plan order, then areas outside the plan with tasks done this week. */
  areas: WeekAreaDto[]
  /** Seven days from `weekStart`. */
  days: WeekDayDto[]
  gridRange: WeekGridRangeDto
}
