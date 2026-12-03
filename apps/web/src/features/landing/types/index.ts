export type DayKind = 'focus' | 'rest' | 'gap'

/** One slice of the day, in minutes: a focus or rest block, or the 30-minute gap after an adhan. */
export interface DaySegment {
  minutes: number
  kind: DayKind
}

export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

/** An example prayer: its clock time (HH:MM) and the minute of the day at the middle of its gap. */
export interface PrayerMark {
  id: PrayerId
  time: string
  minute: number
}

export interface StripSegment {
  /** Minute of the day where the segment starts: unique, so it is the React key. */
  start: number
  grow: number
  kind: DayKind
}

/** A prayer marker on the strip: `offset` is the percentage from the start edge. */
export interface StripMark {
  id: PrayerId
  time: string
  offset: number
}
