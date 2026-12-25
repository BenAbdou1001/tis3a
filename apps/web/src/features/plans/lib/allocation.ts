import { FOCUS_POINTS, SWATCHES } from '@tis3a/contracts'
import type { Block, Swatch } from '@tis3a/contracts'
import { weekLength, type Week } from '@/shared/lib/week'
import type { PreviewBlock } from '../types'

// Client copy of the API's plan rules (apps/api plans.util), so the form previews a plan before it exists.
// Keep both in step: the server stays the authority once the plan is saved.

const PlannedStepMinutes = 30

/** Domain rule: `points ÷ 9 × target`, rounded to the nearest 30 minutes. */
export function plannedMinutes(points: number, targetMinutes: number): number {
  return (
    Math.round((points / FOCUS_POINTS) * (targetMinutes / PlannedStepMinutes)) *
    PlannedStepMinutes
  )
}

/** Domain rule: a week's share of the weekly target, by its days (a short week has fewer), in 30-minute steps. */
export function weekTargetMinutes(targetMinutes: number, week: Week): number {
  const steps = (targetMinutes * weekLength(week)) / 7 / PlannedStepMinutes
  return Math.max(1, Math.round(steps)) * PlannedStepMinutes
}

export function totalPoints(points: Readonly<Record<string, number>>): number {
  return Object.values(points).reduce((sum, value) => sum + value, 0)
}

/**
 * Domain rule "Arrange": the day's focus blocks, longest first (ties: earlier start), each go to the area with the
 * most remaining share of the day's focus minutes; 0-point areas get none, ties keep the order of `points`.
 */
export function allocateBlocks(
  blocks: readonly PreviewBlock[],
  points: readonly { key: string; points: number }[],
): Map<Block, string> {
  // `HH:MM` strings sort as times.
  const focus = [...blocks].sort(
    (a, b) =>
      b.durationMinutes - a.durationMinutes || a.start.localeCompare(b.start),
  )
  const total = focus.reduce((sum, block) => sum + block.durationMinutes, 0)
  // Remaining share × 9 × total minutes: whole numbers, so ties compare exactly.
  const remaining = points
    .filter((point) => point.points > 0)
    .map((point) => ({ key: point.key, left: point.points * total }))
  const owners = new Map<Block, string>()
  for (const block of focus) {
    const best = remaining.reduce<(typeof remaining)[number] | undefined>(
      (top, area) => (!top || area.left > top.left ? area : top),
      undefined,
    )
    if (!best) {
      break
    }
    best.left -= block.durationMinutes * FOCUS_POINTS
    owners.set(block.name, best.key)
  }
  return owners
}

/** The server's rule (areas util): the least used swatch, first in swatch order on a tie. */
export function nextSwatch(used: readonly Swatch[]): Swatch {
  const uses = (swatch: Swatch) =>
    used.filter((candidate) => candidate === swatch).length
  return SWATCHES.reduce((best, swatch) =>
    uses(swatch) < uses(best) ? swatch : best,
  )
}
