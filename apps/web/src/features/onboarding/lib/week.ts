import type { Weekday } from '@tis3a/contracts'
import { localDateIn } from '@/shared/lib/date'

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
