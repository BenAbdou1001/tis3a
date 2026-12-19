import { addDays } from '@/shared/lib/week'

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
