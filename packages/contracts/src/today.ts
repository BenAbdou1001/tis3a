import type { DayDivisionDto } from './dayparts.js'
import type { DayBlockDto, DayPrayerDto } from './days.js'
import type { HabitDto } from './habits.js'
import type { SessionDto, TimerDto } from './sessions.js'
import type { Block, Prayer } from './shared.js'
import type { TaskDto } from './tasks.js'

export const TODAY_NOW_KINDS = ['block', 'prayer', 'night'] as const
export type TodayNowKind = (typeof TODAY_NOW_KINDS)[number]

/** A block of a day (today, or a day of `WeekDto`); `areaId` is the area the plan gives it (arrange focus block), else `null`. */
export interface TodayBlockDto extends DayBlockDto {
  areaId: string | null
  /** How the user divided it that day (it wins over `type` and `areaId`), else `null`. */
  division: DayDivisionDto | null
}

/**
 * Where the server clock falls today. `block` is set for kind `block`, `prayer` for kind `prayer` (the 30 minutes after
 * an adhan), neither for `night`. `nextPrayer` and `minutesToNextPrayer` are `null` after Isha.
 */
export interface TodayNowDto {
  kind: TodayNowKind
  block: Block | null
  prayer: Prayer | null
  nextPrayer: Prayer | null
  minutesToNextPrayer: number | null
  /** The undone habit whose window holds now (the one ending first when windows overlap), else `null`: "Habit time". */
  habit: HabitDto | null
}

/** Minutes logged on one area. */
export interface TodayAreaMinutesDto {
  areaId: string
  minutes: number
}

/** The week plan as Today shows it. Minutes are logged sessions; `targetMinutes` is the user's weekly target. */
export interface TodayPlanDto {
  goalText: string
  weekMinutes: number
  targetMinutes: number
  todayMinutes: number
  /** Areas with minutes today, most first. */
  todayByArea: TodayAreaMinutesDto[]
}

/** "{Area} has N of 9 points": the area's points today. */
export interface TodayReasonDto {
  areaId: string
  points: number
}

/** An area to offer in own mode: its points today and the planned minutes still to do this week (at least 0). */
export interface TodayOwnAreaDto {
  areaId: string
  points: number
  minutesLeft: number
}

/**
 * What to work on in the current focus block. Arrange: the block's area and its next open task (goal tasks first, then
 * the oldest `thisWeek` task; `null` when none). Own: the areas with points, most minutes left first, no task. A block
 * the user divided today answers as arrange with the area of the part holding now, in both modes and without a plan.
 */
export type TodayRecommendationDto =
  | { mode: 'arrange'; areaId: string; task: TaskDto | null; reason: TodayReasonDto }
  | { mode: 'own'; areas: TodayOwnAreaDto[] }

/**
 * Response of GET /v1/today: everything Today renders, cached per user for 30 s and cleared by any write of the user.
 * `plan` is `null` without a plan this week (clients show "Plan your week"). `recommendation` is `null` without a plan,
 * outside a focus block (rest block, prayer gap, night) or when the plan gives the block no area; in a divided block, when
 * the part holding now is rest or open. Without a saved location: 422 `users.settingsIncomplete`.
 */
export interface TodayDto {
  /** The user's local `YYYY-MM-DD`. */
  date: string
  /** ISO timestamp of the server clock when answering. */
  serverNow: string
  prayers: DayPrayerDto[]
  blocks: TodayBlockDto[]
  now: TodayNowDto
  timer: TimerDto | null
  plan: TodayPlanDto | null
  /** Oldest first. */
  sessionsToday: SessionDto[]
  recommendation: TodayRecommendationDto | null
  /** The active habits as in GET /v1/habits/list. */
  habits: HabitDto[]
}
