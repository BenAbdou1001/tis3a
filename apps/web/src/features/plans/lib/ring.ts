import { FOCUS_POINTS } from '@tis3a/contracts'
import type { Swatch } from '@tis3a/contracts'
import type { RingPoint } from '@/shared/components/common/PointsRing'

interface RingArea {
  swatch: Swatch
  points: number
  /** Its points before the change: the ones above them stand out. */
  was?: number
}

/** The nine places as they would be: each area's points in its colour, the ones not given yet wait. */
export function givenRing(areas: readonly RingArea[]): RingPoint[] {
  const given = areas.flatMap(({ swatch, points, was = points }) =>
    Array.from({ length: points }, (_, index): RingPoint => ({
      swatch,
      fill: 1,
      strong: index >= was,
    })),
  )
  return Array.from(
    { length: FOCUS_POINTS },
    (_, index) => given[index] ?? { swatch: null, fill: 0, open: true },
  )
}
