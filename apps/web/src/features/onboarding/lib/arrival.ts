import type { Weekday } from '@tis3a/contracts'
import type { SkyPrayer } from '@/shared/lib/sky'
import { addDays, weekLength, weekOf } from '@/shared/lib/week'

/** Sunday; the user chooses another day while planning the first week. */
export const DEFAULT_WEEK_START: Weekday = 6

export type DayPart = 'dawn' | 'morning' | 'noon' | 'asr' | 'maghrib' | 'isha'

const PARTS: readonly DayPart[] = [
  'dawn',
  'morning',
  'noon',
  'asr',
  'maghrib',
  'isha',
]

export interface Arrival {
  part: DayPart
  /** The days of this week still to live, 0 when it is over; the evening after Isha does not count as one. */
  daysLeft: number
  /** The first day to plan, after Isha: tomorrow, whatever day the user then starts weeks on. */
  from: string | null
}

/** When a new user joins: the part of the day, and what is left of the week. */
export function arrivalOf(
  date: string,
  minute: number,
  prayers: readonly SkyPrayer[],
): Arrival {
  const { end } = weekOf(date, {
    weekStartDow: DEFAULT_WEEK_START,
    weekStartNext: null,
  })
  const part =
    PARTS[prayers.filter((prayer) => prayer.minute <= minute).length] ?? 'isha'
  const isOver = part === 'isha'
  return {
    part,
    daysLeft: weekLength({ start: date, end }) - (isOver ? 1 : 0),
    from: isOver ? addDays(date, 1) : null,
  }
}
