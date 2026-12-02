import type { DaySegment, PrayerMark } from '../types'

// An illustrative day (not a real location): ten blocks (focus or rest) and the five 30-minute gaps after each adhan,
// built with the block rules in guides/general/domain-rules.md. The segments add up to 24 hours.
export const EXAMPLE_DAY: readonly DaySegment[] = [
  { minutes: 270, kind: 'rest' }, // before Fajr
  { minutes: 30, kind: 'gap' },
  { minutes: 430, kind: 'focus' }, // after Fajr
  { minutes: 60, kind: 'focus' }, // before Dhuhr
  { minutes: 30, kind: 'gap' },
  { minutes: 155, kind: 'focus' }, // after Dhuhr
  { minutes: 60, kind: 'rest' }, // before Asr
  { minutes: 30, kind: 'gap' },
  { minutes: 125, kind: 'focus' }, // after Asr
  { minutes: 60, kind: 'rest' }, // before Maghrib
  { minutes: 30, kind: 'gap' },
  { minutes: 48, kind: 'focus' }, // after Maghrib
  { minutes: 32, kind: 'focus' }, // before Isha
  { minutes: 30, kind: 'gap' },
  { minutes: 50, kind: 'rest' }, // after Isha
]

export const EXAMPLE_PRAYERS: readonly PrayerMark[] = [
  { id: 'fajr', time: '04:30', minute: 285 },
  { id: 'dhuhr', time: '13:10', minute: 805 },
  { id: 'asr', time: '17:15', minute: 1050 },
  { id: 'maghrib', time: '20:50', minute: 1265 },
  { id: 'isha', time: '22:40', minute: 1375 },
]
