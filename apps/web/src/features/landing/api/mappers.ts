import type { DaySegment, PrayerMark, StripMark, StripSegment } from '../types'

export const MINUTES_PER_DAY = 1440

// The landing page has no API (static, W0.6), so this maps the example day to what the strip draws.
export const toStrip = (segments: readonly DaySegment[]): StripSegment[] => {
  let start = 0
  return segments.map(({ minutes, kind }) => {
    const segment = { start, grow: minutes, kind }
    start += minutes
    return segment
  })
}

export const toMarks = (marks: readonly PrayerMark[]): StripMark[] =>
  marks.map(({ id, time, minute }) => ({
    id,
    time,
    offset: Math.round((minute / MINUTES_PER_DAY) * 10000) / 100,
  }))
