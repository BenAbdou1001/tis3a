import { dayMonth, dayRange, isRamadan } from '@/shared/lib/date'
import { addDays } from '@/shared/lib/week'
import type { InsightsRange, InsightsSearch } from '../types'

/** The API's limit: a range holds at most 366 days, both ends included. */
export const MAX_RANGE_DAYS = 366

/** Days from `from` to `to`, both included. */
export const countDays = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1

/** The first day of the month `back` months before the month of `date`. */
const monthStart = (date: string, back: number): string =>
  new Date(
    Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1 - back),
  )
    .toISOString()
    .slice(0, 10)

/**
 * The dates a period covers, from the server's local `today`. Three months and a year start on the first of a month, so
 * each bar is a whole month. A custom range without dates is the last 14 days; its ends are put in order.
 */
export function rangeOf(search: InsightsSearch, today: string): InsightsRange {
  switch (search.period ?? 'month') {
    case 'month':
      return { from: addDays(today, -29), to: today }
    case '3m':
      return { from: monthStart(today, 2), to: today }
    case 'year':
      return { from: monthStart(today, 11), to: today }
    case 'custom': {
      const from = search.from ?? addDays(today, -13)
      const to = search.to ?? today
      return from <= to ? { from, to } : { from: to, to: from }
    }
  }
}

export const isTooLong = ({ from, to }: InsightsRange): boolean =>
  countDays(from, to) > MAX_RANGE_DAYS

/** The last whole Ramadan before `today`, by the Umm al-Qura calendar. */
function lastRamadan(today: string): InsightsRange {
  let to = addDays(today, -1)
  // The day after it is no longer Ramadan: a Ramadan still running is not the last one.
  while (!(isRamadan(to) && !isRamadan(addDays(to, 1)))) {
    to = addDays(to, -1)
  }
  let from = to
  while (isRamadan(addDays(from, -1))) {
    from = addDays(from, -1)
  }
  return { from, to }
}

/** The ready ranges of the custom period. */
export const presetRanges = (today: string) => ({
  thisMonth: { from: monthStart(today, 0), to: today },
  lastMonth: {
    from: monthStart(today, 1),
    to: addDays(monthStart(today, 0), -1),
  },
  ramadan: lastRamadan(today),
  // shortcut: the last 366 days, the most the API serves; a longer record needs a wider limit there.
  start: { from: addDays(today, 1 - MAX_RANGE_DAYS), to: today },
})

/** "25 نوفمبر – 24 ديسمبر", with the years when they differ. */
export function rangeText({ from, to }: InsightsRange): string {
  if (from === to) {
    return dayMonth(from)
  }
  const [year, lastYear] = [from.slice(0, 4), to.slice(0, 4)]
  return year === lastYear
    ? dayRange(from, to)
    : `${dayMonth(from)} ${year} – ${dayMonth(to)} ${lastYear}`
}
