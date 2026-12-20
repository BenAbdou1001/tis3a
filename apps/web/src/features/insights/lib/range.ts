import type { Weekday } from '@tis3a/contracts'
import { addDays, daysIntoWeek } from '@/shared/lib/week'
import type { InsightsRange, InsightsSearch } from '../types'

/** The API's limit: a range holds at most 366 days, both ends included. */
export const MAX_RANGE_DAYS = 366

/** Days from `from` to `to`, both included. */
export const countDays = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1

/**
 * The dates a period covers, from the server's local `today`. A custom range without dates is the last 14 days; its
 * ends are put in order.
 */
export function rangeOf(
  search: InsightsSearch,
  today: string,
  weekStartDow: Weekday,
): InsightsRange {
  const thisWeek = addDays(today, -daysIntoWeek(today, weekStartDow))
  switch (search.period ?? 'week') {
    case 'week':
      return { from: thisWeek, to: addDays(thisWeek, 6) }
    case 'lastWeek':
      return { from: addDays(thisWeek, -7), to: addDays(thisWeek, -1) }
    case '30d':
      return { from: addDays(today, -29), to: today }
    case 'custom': {
      const from = search.from ?? addDays(today, -13)
      const to = search.to ?? today
      return from <= to ? { from, to } : { from: to, to: from }
    }
  }
}

export const isTooLong = ({ from, to }: InsightsRange): boolean =>
  countDays(from, to) > MAX_RANGE_DAYS
