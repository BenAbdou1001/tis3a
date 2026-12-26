import type { FirstWeek } from '@/shared/stores/first-week-store'
import type { WeekView } from '../types'

/**
 * What the guide of the first visit speaks of: the nine points, their times, the rebalance (practised in its panel), then
 * `end`; `ahead`: the week begins tomorrow, so the rebalance waits for it. `behind`, on any later visit: an area fell
 * behind, so the rebalance is offered. `home`: the dot goes back into the logo.
 */
export type WeekGuideStage =
  'points' | 'times' | 'balance' | 'ahead' | 'end' | 'behind' | 'home'

/** Where the guide starts on this week, or `null`: nothing waits, there is no plan yet, or the wrap-up goes first. */
export function firstStage(
  waits: FirstWeek['weekGuide'],
  view: Pick<WeekView, 'isCurrent' | 'isPast' | 'plan'>,
  isWrapUpDue: boolean,
): WeekGuideStage | null {
  if (view.plan?.status !== 'active' || view.isPast || isWrapUpDue) {
    return null
  }
  if (waits === 'all') {
    return 'points'
  }
  return waits === 'balance' && view.isCurrent ? 'balance' : null
}
