import type { MeSettingsDto, Weekday } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { hmIn, localDateIn } from '@/shared/lib/date'

/** Saturday first, then the week in order (0 = Monday … 6 = Sunday): how a week-start picker reads right to left. */
const WEEK_ORDER: readonly Weekday[] = [5, 6, 0, 1, 2, 3, 4]

/** The seven days as week-start choices (settings and onboarding). */
export const weekStartOptions = () =>
  WEEK_ORDER.map((day) => ({
    value: String(day),
    label: t(`common.weekdays.${day}`),
  }))

/** How the user's weeks are aligned: `weekStartDow` (0 = Monday … 6 = Sunday, as the API counts) until a waiting change applies. */
export type WeekCalendar = Pick<MeSettingsDto, 'weekStartDow' | 'weekStartNext'>

/** One user-week, both ends `YYYY-MM-DD`: 7 days, or fewer for the short week before a week-start change. */
export interface Week {
  start: string
  end: string
}

/** The first day of the week holding `date` when weeks start on `dow`. */
function alignedStart(date: string, dow: Weekday): string {
  // getUTCDay counts from Sunday, the API from Monday.
  const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7
  return addDays(date, -((weekday - dow + 7) % 7))
}

/**
 * The user-week holding `date`, as the API counts it (A1.8 FR-04): before `weekStartNext.from` weeks start on
 * `weekStartDow` and the last of them ends the day before it (the short week); from it they start on `weekStartNext.dow`.
 */
export function weekOf(date: string, calendar: WeekCalendar): Week {
  const next = calendar.weekStartNext
  if (next !== null && date >= next.from) {
    const start = alignedStart(date, next.dow)
    return { start, end: addDays(start, 6) }
  }
  const start = alignedStart(date, calendar.weekStartDow)
  const end = addDays(start, 6)
  return {
    start,
    end: next !== null && end >= next.from ? addDays(next.from, -1) : end,
  }
}

/** How many days `week` has: 7, or 1–6 for the short week. */
export function weekLength({ start, end }: Week): number {
  return Math.round(
    (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) /
      86_400_000 +
      1,
  )
}

/** The week after (`step` 1) or before (`step` -1) the week starting on `weekStart`. */
export function adjacentWeek(
  weekStart: string,
  calendar: WeekCalendar,
  step: 1 | -1,
): Week {
  const week = weekOf(weekStart, calendar)
  return weekOf(
    step === 1 ? addDays(week.end, 1) : addDays(week.start, -1),
    calendar,
  )
}

/** The next or previous week that can be planned: the short week is skipped. */
export function adjacentPlannableWeek(
  weekStart: string,
  calendar: WeekCalendar,
  step: 1 | -1,
): Week {
  const week = adjacentWeek(weekStart, calendar, step)
  return weekLength(week) === 7
    ? week
    : adjacentWeek(week.start, calendar, step)
}

/** `YYYY-MM-DD` of the first day of the week holding today at `timezone`. */
export function currentWeekStart(
  timezone: string,
  calendar: WeekCalendar,
  now: Date = new Date(),
): string {
  return weekOf(localDateIn(timezone, now), calendar).start
}

/** The local date `days` after `date` (negative goes back); both `YYYY-MM-DD`. */
export function addDays(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

/** Minutes since local midnight at `timezone`. */
export function minuteIn(timezone: string, now: Date = new Date()): number {
  const [hours = 0, minutes = 0] = hmIn(timezone, now).split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * The ISO 8601 week number shown in the header ("الأسبوع 27"), taken from the middle of the week (`weekStart` + 3) so a
 * week that does not start on Monday still gets the number most of its days carry.
 */
export function weekNumber(weekStart: string): number {
  const day = new Date(`${addDays(weekStart, 3)}T00:00:00Z`)
  // The Thursday of that ISO week decides its year.
  day.setUTCDate(day.getUTCDate() + 3 - ((day.getUTCDay() + 6) % 7))
  const firstThursday = new Date(Date.UTC(day.getUTCFullYear(), 0, 4))
  firstThursday.setUTCDate(
    firstThursday.getUTCDate() + 3 - ((firstThursday.getUTCDay() + 6) % 7),
  )
  return 1 + Math.round((day.getTime() - firstThursday.getTime()) / 604_800_000)
}

/**
 * The week the wrap-up closes on `date`: the previous plannable week while its plan is still open (never wrapped up),
 * else this week.
 * shortcut: looks back one week only; an older open week stays open until the API offers a list of them.
 */
export function wrapUpWeekStart(
  date: string,
  calendar: WeekCalendar,
  lastWeekOpen: boolean,
): string {
  const thisWeek = weekOf(date, calendar).start
  return lastWeekOpen
    ? adjacentPlannableWeek(thisWeek, calendar, -1).start
    : thisWeek
}
