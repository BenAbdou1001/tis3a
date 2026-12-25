import { FOCUS_POINTS, SWATCHES } from '@tis3a/contracts'
import type { Block, Swatch } from '@tis3a/contracts'
import { weekLength, type Week } from '@/shared/lib/week'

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

/** A session placed in a block: so many minutes of an area (or draft), at any time of the block. */
export interface PlanSlot {
  key: string
  minutes: number
}

const SessionMinutes = 90

/**
 * Domain rule "Arrange": sessions until each area has its `hours` (multiples of 30 minutes), one per block, in the free
 * `minutes` of the blocks of each day (in day order). The next session goes to the day with the least so far, in its
 * longest free block, for the area with the most left, one not on that day yet if possible. Sessions are 90 minutes at
 * most, longer only when the week would not hold the hours.
 */
export function placeSessions(
  days: readonly (readonly { block: Block; minutes: number }[])[],
  hours: readonly PlanSlot[],
): Map<Block, PlanSlot>[] {
  const free = days.map((blocks) =>
    blocks
      .map(({ block, minutes }) => ({
        block,
        minutes: Math.floor(minutes / PlannedStepMinutes) * PlannedStepMinutes,
      }))
      .filter(({ minutes }) => minutes > 0)
      // Stable: equal lengths keep the day's order.
      .sort((a, b) => b.minutes - a.minutes),
  )
  const longest = Math.max(0, ...free.flat().map(({ minutes }) => minutes))
  for (let limit = SessionMinutes; ; limit += PlannedStepMinutes) {
    const left = hours.map((area) => ({ ...area }))
    const open = free.map((blocks) => ({
      blocks: [...blocks],
      load: 0,
      placed: new Map<Block, PlanSlot>(),
    }))
    for (;;) {
      const waiting = left.filter(({ minutes }) => minutes > 0)
      const [day] = open
        .filter(({ blocks }) => blocks.length > 0)
        .sort((a, b) => a.load - b.load)
      const isThere = (key: string) =>
        Number([...(day?.placed.values() ?? [])].some((s) => s.key === key))
      const [area] = waiting.sort(
        (a, b) => isThere(a.key) - isThere(b.key) || b.minutes - a.minutes,
      )
      const slot = area && day?.blocks.shift()
      if (!day || !area || !slot) {
        break
      }
      const minutes = Math.min(limit, area.minutes, slot.minutes)
      day.placed.set(slot.block, { key: area.key, minutes })
      day.load += minutes
      area.minutes -= minutes
    }
    if (limit >= longest || left.every(({ minutes }) => minutes <= 0)) {
      return open.map(({ placed }) => placed)
    }
  }
}

/** The server's rule (areas util): the least used swatch, first in swatch order on a tie. */
export function nextSwatch(used: readonly Swatch[]): Swatch {
  const uses = (swatch: Swatch) =>
    used.filter((candidate) => candidate === swatch).length
  return SWATCHES.reduce((best, swatch) =>
    uses(swatch) < uses(best) ? swatch : best,
  )
}
