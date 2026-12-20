import type { Weekday } from '@tis3a/contracts'
import { hmIn, localDateIn } from '@/shared/lib/date'

/** `YYYY-MM-DD` of the first day of the week holding today at `timezone`; `weekStartDow` is 0 = Monday … 6 = Sunday, as the API counts. */
export function currentWeekStart(
  timezone: string,
  weekStartDow: Weekday,
  now: Date = new Date(),
): string {
  const day = new Date(`${localDateIn(timezone, now)}T00:00:00Z`)
  const daysBack = (((day.getUTCDay() + 6) % 7) - weekStartDow + 7) % 7
  day.setUTCDate(day.getUTCDate() - daysBack)
  return day.toISOString().slice(0, 10)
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

/** Days since the week started on `date` (0 = its first day, 6 = its last); `weekStartDow` 0 = Monday, as the API counts. */
export function daysIntoWeek(date: string, weekStartDow: Weekday): number {
  // getUTCDay counts from Sunday, the API from Monday.
  const dow = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7
  return (dow - weekStartDow + 7) % 7
}

/**
 * The week the wrap-up closes on `date`: last week while its plan is still open (never wrapped up), else this week.
 * shortcut: looks back one week only; an older open week stays open until the API offers a list of them.
 */
export function wrapUpWeekStart(
  date: string,
  weekStartDow: Weekday,
  lastWeekOpen: boolean,
): string {
  const thisWeek = addDays(date, -daysIntoWeek(date, weekStartDow))
  return lastWeekOpen ? addDays(thisWeek, -7) : thisWeek
}
