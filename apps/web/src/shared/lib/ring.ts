import { FOCUS_POINTS } from '@tis3a/contracts'
import type { Swatch } from '@tis3a/contracts'
import type { RingPoint } from '@/shared/components/common/PointsRing'

interface FilledArea {
  id: string
  swatch: Swatch
  points: number
  plannedMinutes: number
  loggedMinutes: number
}

/** The nine points in area order, each full by the share of its area's time already logged; `active` stands out. */
export function weekRing(
  areas: readonly FilledArea[],
  active: string | null = null,
): RingPoint[] {
  const points = areas.flatMap((area) => {
    const share = area.loggedMinutes / Math.max(1, area.plannedMinutes)
    return Array.from({ length: area.points }, (_, index): RingPoint => ({
      swatch: area.swatch,
      fill: Math.min(1, Math.max(0, share * area.points - index)),
      strong: area.id === active,
    }))
  })
  // Without a plan the ring is there, empty.
  return points.length > 0
    ? points
    : Array.from({ length: FOCUS_POINTS }, () => ({ swatch: null, fill: 0 }))
}
