import type { DayPrayerDto } from './days.js'
import type { PlanDto } from './plans.js'
import type { SessionDto } from './sessions.js'
import type { Prayer } from './shared.js'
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
  activeDays: number
  /** Plan areas in plan order, then areas outside the plan with work or tasks done this week. */
  areas: WeekAreaDto[]
  /** Seven days from `weekStart`. */
  days: WeekDayDto[]
}

/** One area of the wrap-up recap. `plannedMinutes` averages the planned minutes of the points in force on each day. */
export interface WeekRecapAreaDto {
  areaId: string
  points: number
  plannedMinutes: number
  loggedMinutes: number
}

/** One day of the recap: the line written when it was closed, and the work done in the order its areas were first worked on. */
export interface WeekRecapDayDto {
  /** `YYYY-MM-DD`. */
  date: string
  note: string | null
  areas: { areaId: string; minutes: number }[]
}

/** An area's open this-week tasks, oldest first: what the wrap-up offers to carry over. */
export interface WeekRecapCarryOverDto {
  areaId: string
  tasks: TaskDto[]
}

/**
 * Response of GET /v1/weeks/recap/:weekStart: the wrap-up's recap and carry-over steps. `areas` are the plan areas in
 * plan order, then areas outside the plan with logged time. `days` are the week's days, fewer than 7 in a short week.
 * `best` is the prayer after which most of the focus was; `habit` the habit kept on the largest part of its days this
 * week (today counts once it is done). `carryOver` groups the open this-week tasks by area, plan areas first. Same week
 * rules as `WeekDto`; without a plan: 404 `plans.notFound`.
 *
 * POST /v1/weeks/share/:weekStart answers the week's share image as POST /v1/closes/share/:id does (`ShareRequest`,
 * `ShareDto`); 404 `closes.notFound` for a week without sessions.
 */
export interface WeekRecapDto {
  /** `YYYY-MM-DD`. */
  weekStart: string
  goal: { goalText: string; doneCount: number; totalCount: number }
  areas: WeekRecapAreaDto[]
  days: WeekRecapDayDto[]
  /** `null` without sessions. */
  best: { prayer: Prayer; minutes: number } | null
  /** `null` while no habit was kept this week. */
  habit: { name: string; done: number; total: number } | null
  carryOver: WeekRecapCarryOverDto[]
}
