import type { Swatch, Verdict, Weekday } from './shared.js'

/** The six parts of a day bounded by its five prayers, in day order. */
export const PRAYER_PERIODS = ['beforeFajr', 'fajrDhuhr', 'dhuhrAsr', 'asrMaghrib', 'maghribIsha', 'afterIsha'] as const
export type PrayerPeriod = (typeof PRAYER_PERIODS)[number]

/**
 * Focus figures of a period. Focused minutes sum the sessions; an active day is an elapsed day with at least one session;
 * `averageMinutes` = minutes ÷ sessions, rounded; `longestMinutes` is the longest session (both 0 without sessions).
 */
export interface InsightsFocusDto {
  minutes: number
  sessions: number
  activeDays: number
  averageMinutes: number
  longestMinutes: number
}

/** The time an area's sessions gave one task. `done` is the task's state now. */
export interface InsightsAreaTaskDto {
  taskId: string
  title: string
  done: boolean
  minutes: number
}

/** One of an area's longest days; `period` is where most of its minutes went. */
export interface InsightsAreaDayDto {
  date: string
  minutes: number
  period: PrayerPeriod
}

/**
 * One area's planned and logged minutes over the period's elapsed days that have a plan. Planned minutes add, per day, a
 * seventh of the planned minutes of the points in force that day (rebalances included), rounded once at the end.
 * Areas with points in a plan of the period come first, then every other area with a session in the period.
 */
export interface InsightsAreaDto {
  areaId: string
  /** The area's name and swatch, archived areas included. */
  name: string
  swatch: Swatch
  plannedMinutes: number
  /** Over the days that have a plan only, to compare with `plannedMinutes`. */
  loggedMinutes: number
  /** Every focused minute of the period, days without a plan included. The areas' `minutes` sum to `focus.minutes`. */
  minutes: number
  /** The same over the previous period; `null` when `previous` is. */
  previousMinutes: number | null
  /** One per `areaBarUnit`, oldest first, the same `start`s for every area. */
  bars: InsightsBarDto[]
  /** At most 3, most minutes first; time on other tasks or on none is the rest of `minutes`. */
  tasks: InsightsAreaTaskDto[]
  /** At most 4, most minutes first. */
  days: InsightsAreaDayDto[]
  /** Where and on which weekday most of its minutes went; `null` without a session. */
  topPeriod: PrayerPeriod | null
  topWeekday: Weekday | null
}

/**
 * One prayer period. A session's minutes are split across the periods it overlaps (from that day's prayer times; minutes
 * past midnight stay in `afterIsha`); it counts in `sessions` and `averageMinutes` only in the period it started.
 */
export interface InsightsPeriodDto {
  period: PrayerPeriod
  minutes: number
  sessions: number
  averageMinutes: number
  /** The area and the weekday that hold most of its minutes; `null` without any. */
  topAreaId: string | null
  topWeekday: Weekday | null
}

/** Focused minutes of one bar: a day, a week or a month. `start` is `YYYY-MM-DD`. */
export interface InsightsBarDto {
  start: string
  minutes: number
}

/**
 * One active habit over the period. Days on record run from the habit's creation to today; today counts only once it is
 * done. `done` counts on-time and late check-offs; `ratePct` = done ÷ days on record, a whole percentage (`null` with no
 * day on record).
 */
export interface InsightsHabitDto {
  habitId: string
  daysOnRecord: number
  done: number
  late: number
  ratePct: number | null
}

/** A day's sessions of one area started in one prayer period, added up. */
export interface InsightsDaySessionDto {
  areaId: string
  period: PrayerPeriod
  minutes: number
}

/** One of the period's longest days: its work, the note of its Daily Close, the tasks finished and the habits done. */
export interface InsightsDayDto {
  date: string
  minutes: number
  /** In day order. */
  sessions: InsightsDaySessionDto[]
  note: string | null
  /** Titles of the tasks finished that day. */
  tasks: string[]
  /** Active habits checked off that day. */
  habitIds: string[]
}

/** The goal of a reviewed week and what its wrap-up said. */
export interface InsightsGoalDto {
  weekStart: string
  goalText: string
  verdict: Verdict
  /** Titles of its goal tasks that are done; filled for the first goal only. */
  tasks: string[]
}

/**
 * A rule-based observation; clients own the wording. Rules, in priority order:
 * - `periodShare`: one prayer period holds ≥ 40 % of the focused minutes.
 * - `planGap`: the area with the largest |logged − planned|, when it is ≥ 60 min and ≥ 30 % of the larger figure.
 * - `habitSteady`: the steadiest habit with ≥ 5 days on record, at ≥ 85 %.
 * - `habitWeak`: the weakest habit (a lone one too) with ≥ 5 days on record, below 60 %.
 * - `habitLate`: the habit most often checked off late, at ≥ 3 late days.
 * - `changeVsPrevious`: the average session moved by ≥ 10 min against a comparable previous period with ≥ 3 sessions.
 * Percentages are whole numbers.
 */
export type InsightsObservationDto =
  | {
      key: 'periodShare'
      params: { period: PrayerPeriod; sharePct: number; minutes: number; totalMinutes: number; sessions: number }
    }
  | { key: 'planGap'; params: { areaId: string; plannedMinutes: number; loggedMinutes: number } }
  | { key: 'habitSteady'; params: { habitId: string; done: number; daysOnRecord: number } }
  | { key: 'habitWeak'; params: { habitId: string; missed: number; daysOnRecord: number } }
  | { key: 'habitLate'; params: { habitId: string; late: number; done: number } }
  | { key: 'changeVsPrevious'; params: { averageMinutes: number; previousAverageMinutes: number } }

export type InsightsObservationKey = InsightsObservationDto['key']

/**
 * Response of GET /v1/insights/get?from=&to= (both `YYYY-MM-DD`, `from` ≤ `to`, at most 366 days; longer: 422
 * `insights.rangeTooLong`; without a saved location: 422 `users.settingsIncomplete`).
 *
 * `previous` holds the figures of the same-length period just before, cut at the same distance as today cuts this one
 * (this week Mon–Wed against last week Mon–Wed); `null` unless both periods are fully on record (on or after the week of
 * the user's first plan, with at least one elapsed day). `bars` are per day up to 31 days, else per week starting on the
 * user's week-start day. An area's bars run from `recordFrom` to today at the latest: per day up to 14 days, per week up to
 * 98, else per month. Observations (at most 4, priority order) need ≥ 3 sessions in the period; with fewer the list is empty.
 */
export interface InsightsDto {
  /** `YYYY-MM-DD`. */
  from: string
  /** `YYYY-MM-DD`. */
  to: string
  /**
   * The first day of the period on record: `from`, or for a newer user the start of their first planned week or their
   * first session, whichever is earlier.
   */
  recordFrom: string
  focus: InsightsFocusDto
  previous: InsightsFocusDto | null
  areas: InsightsAreaDto[]
  /** All six, in day order. */
  periods: InsightsPeriodDto[]
  barUnit: 'day' | 'week'
  bars: InsightsBarDto[]
  /** What one bar of `areas[].bars` covers. */
  areaBarUnit: 'day' | 'week' | 'month'
  /** At most 4, most minutes first (the newest of equal days). */
  days: InsightsDayDto[]
  /** The latest achieved goal, then up to 3 other reviewed weeks, newest first. Empty without an achieved goal. */
  goals: InsightsGoalDto[]
  /** Active habits by position. */
  habits: InsightsHabitDto[]
  observations: InsightsObservationDto[]
}
