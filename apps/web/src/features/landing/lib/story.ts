// The illustrative week the landing story draws. Decoration: the captions carry the meaning, nothing here is real data.

export type StoryArea = 'work' | 'study' | 'sport'
export const AREAS: readonly StoryArea[] = ['work', 'study', 'sport']

/** The nine points before and after the urgent project: work takes more from today on. */
export const POINTS_BEFORE: readonly number[] = [4, 3, 2]
export const POINTS_AFTER: readonly number[] = [6, 2, 1]

/** Weekly minutes for some points of the default 19 h target: `round(points ÷ 9 × 19 × 2) ÷ 2` hours (domain-rules). */
export const weeklyMinutes = (points: number) =>
  (Math.round((points / 9) * 19 * 2) / 2) * 60

/** Which area each of the nine ring segments goes to, one per point, in area order. */
export const ringOwners = (points: readonly number[]): StoryArea[] =>
  points.flatMap((count, index) =>
    Array.from({ length: count }, () => AREAS[index] ?? 'work'),
  )

/** Where the scattered pieces wait (percent of their own size), turned (degrees): attention pulled everywhere. */
export const SCATTER: readonly { x: number; y: number; r: number }[] = [
  { x: -70, y: -55, r: -50 },
  { x: 85, y: -70, r: 60 },
  { x: 95, y: 20, r: -30 },
  { x: 60, y: 90, r: 75 },
  { x: -10, y: 110, r: -65 },
  { x: -85, y: 70, r: 40 },
  { x: -110, y: -5, r: -85 },
  { x: -45, y: -95, r: 25 },
  { x: 25, y: -115, r: -20 },
]

export type DistractionId =
  | 'mail'
  | 'deadline'
  | 'meeting'
  | 'report'
  | 'gym'
  | 'book'
  | 'call'
  | 'alerts'
  | 'clock'

/**
 * The pulls on attention around the hero's headline: where they sit (percent of the hero), how they lean (degrees).
 * `wide` ones show from `sm` up, so a phone keeps four, above and below the text.
 */
export const DISTRACTIONS: readonly {
  id: DistractionId
  top: number
  start: number
  r: number
  wide?: boolean
}[] = [
  { id: 'mail', top: 5, start: 6, r: -10 },
  { id: 'deadline', top: 4, start: 74, r: 8 },
  { id: 'report', top: 30, start: 3, r: 7, wide: true },
  { id: 'meeting', top: 26, start: 86, r: 6, wide: true },
  { id: 'book', top: 58, start: 5, r: -8, wide: true },
  { id: 'gym', top: 46, start: 90, r: -14, wide: true },
  { id: 'clock', top: 68, start: 82, r: 0, wide: true },
  { id: 'alerts', top: 84, start: 12, r: -6 },
  { id: 'call', top: 84, start: 70, r: 12 },
]

/** One example week, Saturday to Friday; today is the third day. Dates only give the day names. */
export const WEEK_DAYS: readonly string[] = [
  '2026-12-19',
  '2026-12-20',
  '2026-12-21',
  '2026-12-22',
  '2026-12-23',
  '2026-12-24',
  '2026-12-25',
]
export const TODAY_INDEX = 2

/** A block in a day row, as [start %, width %, area]. */
export type RowBlock = readonly [number, number, StoryArea]

/** Sessions already recorded on the days before today. */
export const DONE_DAYS: readonly (readonly RowBlock[])[] = [
  [
    [6, 22, 'work'],
    [40, 10, 'study'],
    [70, 8, 'sport'],
  ],
  [
    [8, 18, 'work'],
    [34, 14, 'study'],
    [62, 10, 'work'],
  ],
]

/**
 * The week the recorded session lands in, day by day: [area, minutes done], or no minutes when it is only planned.
 * Today's second one is the session the scene records.
 */
export const WEEK_SESSIONS: readonly (readonly (readonly [
  StoryArea,
  number?,
])[])[] = [
  [
    ['work', 90],
    ['study', 60],
    ['sport', 45],
  ],
  [
    ['work', 90],
    ['study', 60],
    ['work', 45],
  ],
  [['work', 90], ['study', 90], ['sport']],
  [['work'], ['study']],
  [['study'], ['work'], ['sport']],
  [['work'], ['study']],
  [],
]
export const SESSION_INDEX = 1

/** The length of today's session, in seconds (1 h 30 min). */
export const SESSION_SECONDS = 90 * 60
