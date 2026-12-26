import { FOCUS_POINTS } from '@tis3a/contracts'
import type { WeekArea, WeekBlock, WeekClock, WeekView } from '../types'
import { aheadFrom } from './calendar'

export interface Behind {
  area: WeekArea
  /** Planned up to now and not worked. */
  minutes: number
}

/**
 * The area whose planned times went by without its work the most, once that is worth a whole point: what a rebalance moves.
 * Without planned times (the user picks each time) nothing went by.
 */
export function behindArea(
  { areas, days, plan, targetMinutes }: WeekView,
  clock: WeekClock,
): Behind | null {
  // shortcut: a week rebalanced once is left alone, count from the last rebalance if people need a second offer.
  if (plan?.rebalances.length !== 0) {
    return null
  }
  const over = days.flatMap(({ date, blocks }) =>
    blocks
      .filter(({ end }) => end <= aheadFrom(date, clock))
      .flatMap(plannedIn),
  )
  const [most] = areas
    .filter(({ points }) => points > 0)
    .map((area) => ({
      area,
      minutes:
        over
          .filter(({ areaId }) => areaId === area.id)
          .reduce((sum, { minutes }) => sum + minutes, 0) - area.loggedMinutes,
    }))
    .sort((a, b) => b.minutes - a.minutes)
  return most && most.minutes >= targetMinutes / FOCUS_POINTS ? most : null
}

const plannedIn = ({ division, areaId, plannedMinutes }: WeekBlock) =>
  division?.parts ?? [{ areaId, minutes: plannedMinutes ?? 0 }]
