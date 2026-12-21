// The intro's illustrative week. Nothing here is saved: the user's real areas and plan come later, from /plan.

export interface DemoArea {
  id: 'work' | 'study' | 'sport'
  swatch: 'violet' | 'teal' | 'ochre'
}

export const DEMO_AREAS: readonly DemoArea[] = [
  { id: 'work', swatch: 'violet' },
  { id: 'study', swatch: 'teal' },
  { id: 'sport', swatch: 'ochre' },
]

export const DEMO_POINTS: readonly number[] = [4, 3, 2]

/** The default weekly focus target, in minutes (domain-rules: 19 h). */
export const DEMO_TARGET_MINUTES = 19 * 60

/** Planned minutes for an area's points: `round(points ÷ 9 × target × 2) ÷ 2` hours (domain-rules). */
export const plannedMinutes = (points: number, target = DEMO_TARGET_MINUTES) =>
  (Math.round((points / 9) * (target / 60) * 2) / 2) * 60

/**
 * Gives `to` one point, taken from the other area with the most points (the first one on a tie). The nine stay nine;
 * an area at 9 already, or a move with nothing to take, returns the same points.
 */
export function givePoint(points: readonly number[], to: number): number[] {
  let from = -1
  points.forEach((value, index) => {
    if (
      index !== to &&
      value > 0 &&
      (from === -1 || value > (points[from] ?? 0))
    ) {
      from = index
    }
  })
  if (from === -1) {
    return [...points]
  }
  return points.map((value, index) =>
    index === to ? value + 1 : index === from ? value - 1 : value,
  )
}

/** Which ring segment (0–8) belongs to which area: segments are handed out in area order, one per point. */
export const segmentOwners = (points: readonly number[]) =>
  points.flatMap((count, area) => Array.from({ length: count }, () => area))

export type DemoBlockKind = 'focus' | 'rest'

/** The intro's example day: ten blocks between the five prayers, with the domain's default focus and rest. */
export const DEMO_DAY: readonly { minutes: number; kind: DemoBlockKind }[] = [
  { minutes: 270, kind: 'rest' }, // before Fajr
  { minutes: 420, kind: 'focus' }, // after Fajr
  { minutes: 60, kind: 'focus' }, // before Dhuhr
  { minutes: 150, kind: 'focus' }, // after Dhuhr
  { minutes: 60, kind: 'rest' }, // before Asr
  { minutes: 120, kind: 'focus' }, // after Asr
  { minutes: 60, kind: 'rest' }, // before Maghrib
  { minutes: 50, kind: 'focus' }, // after Maghrib
  { minutes: 30, kind: 'focus' }, // before Isha
  { minutes: 70, kind: 'rest' }, // after Isha
]

/** The prayer that ends each block (the ten blocks sit around five prayers; the last runs to midnight). */
export const DEMO_PRAYER_AFTER: readonly (
  'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | null
)[] = ['fajr', null, 'dhuhr', null, 'asr', null, 'maghrib', null, 'isha', null]
