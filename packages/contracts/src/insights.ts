import type { Swatch } from './shared.js'

/** The six parts of a day bounded by its five prayers, in day order. */
export const PRAYER_PERIODS = ['beforeFajr', 'fajrDhuhr', 'dhuhrAsr', 'asrMaghrib', 'maghribIsha', 'afterIsha'] as const
export type PrayerPeriod = (typeof PRAYER_PERIODS)[number]

/**
 * Focus figures of a period. Focused minutes sum the sessions; an active day is an elapsed day with at least one session;
 * `averageMinutes` = minutes ÷ sessions, rounded (0 without sessions).
 */
export interface InsightsFocusDto {
  minutes: number
  sessions: number
  activeDays: number
  averageMinutes: number
}

/**
 * One area's planned and logged minutes over the period's elapsed days that have a plan. Planned minutes add, per day, a
 * seventh of the planned minutes of the points in force that day (rebalances included), rounded once at the end.
 * Areas with points in a plan of the period come first, then areas with logged time only.
 */
export interface InsightsAreaDto {
  areaId: string
  /** The area's name and swatch, archived areas included. */
  name: string
  swatch: Swatch
  plannedMinutes: number
  loggedMinutes: number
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
}

/** Focused minutes of one bar: a day, or a week starting on the user's week-start day. `start` is `YYYY-MM-DD`. */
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
 * the user's first plan, with at least one elapsed day). `bars` are per day up to 31 days, else per week. Observations
 * (at most 4, priority order) need ≥ 3 sessions in the period; with fewer the list is empty.
 */
export interface InsightsDto {
  /** `YYYY-MM-DD`. */
  from: string
  /** `YYYY-MM-DD`. */
  to: string
  focus: InsightsFocusDto
  previous: InsightsFocusDto | null
  areas: InsightsAreaDto[]
  /** All six, in day order. */
  periods: InsightsPeriodDto[]
  barUnit: 'day' | 'week'
  bars: InsightsBarDto[]
  /** Active habits by position. */
  habits: InsightsHabitDto[]
  observations: InsightsObservationDto[]
}
