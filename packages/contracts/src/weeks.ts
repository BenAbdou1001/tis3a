import type { DayPrayerDto } from './days.js'
import type { PlanDto } from './plans.js'
import type { SessionDto } from './sessions.js'
import type { TaskDto } from './tasks.js'
import type { TodayBlockDto } from './today.js'

/**
 * One area of the week. Plan areas come first, in plan order: `points` are the plan's current points; `plannedMinutes`
 * averages the planned minutes of the points in force on each day (rebalances included). Then every other area with a
 * session or a task done during the week (with or without a plan): `points` and `plannedMinutes` 0. `tasks` are the
 * area's open tasks and the ones done during the week, oldest first, each with its derived state. `expanded` is `true` when the area holds an open goal task.
 */
export interface WeekAreaDto {
  areaId: string
  points: number
  plannedMinutes: number
  loggedMinutes: number
  expanded: boolean
  tasks: TaskDto[]
}

/** One day of the week: its prayers, what each block is for and the work done. */
export interface WeekDayDto {
  /** `YYYY-MM-DD`. */
  date: string
  prayers: DayPrayerDto[]
  /** The ten blocks, with the plan's area and the user's own division, as Today shows them. */
  blocks: TodayBlockDto[]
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
 * Reading never creates data. `plan` is `null` without a plan (then `areas` holds only areas with work or tasks done that week). Elapsed days are the week's days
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
  /** Plan areas in plan order, then areas outside the plan with work or tasks done this week. */
  areas: WeekAreaDto[]
  /** Seven days from `weekStart`. */
  days: WeekDayDto[]
  gridRange: WeekGridRangeDto
}

/**
 * One area of the wrap-up recap. `plannedMinutes` averages the planned minutes of the points in force on each day;
 * `plannedPct` is the plan's points ÷ 9 and `actualPct` the area's share of the week's logged minutes (0 when nothing
 * is logged), both whole percentages; `gap` = `actualPct − plannedPct`.
 */
export interface WeekRecapAreaDto {
  areaId: string
  points: number
  plannedMinutes: number
  loggedMinutes: number
  plannedPct: number
  actualPct: number
  gap: number
}

/** An area's open this-week tasks, oldest first: what the wrap-up offers to carry over. */
export interface WeekRecapCarryOverDto {
  areaId: string
  tasks: TaskDto[]
}

/**
 * Response of GET /v1/weeks/recap/:weekStart: the wrap-up's recap and carry-over steps. `areas` are the plan areas,
 * then areas outside the plan with logged time, sorted by |gap| (largest first; ties keep that order). `carryOver`
 * groups the open this-week tasks by area, plan areas first. Same week rules as `WeekDto`; without a plan: 404
 * `plans.notFound`.
 */
export interface WeekRecapDto {
  /** `YYYY-MM-DD`. */
  weekStart: string
  goal: { goalText: string; doneCount: number; totalCount: number }
  areas: WeekRecapAreaDto[]
  carryOver: WeekRecapCarryOverDto[]
}
