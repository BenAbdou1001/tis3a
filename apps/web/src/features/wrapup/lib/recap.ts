import type { Recap, RecapArea } from '../types'

export type Summary =
  /** Under a quarter of the plan. */
  | { kind: 'small' }
  /** A week of fewer than seven days. */
  | { kind: 'short' }
  /** One area got more than planned, another clearly less. */
  | { kind: 'shift'; over: RecapArea; under: RecapArea }
  | { kind: 'close' }

/** What the one sentence of the recap says. */
export function summaryOf({
  areas,
  days,
  loggedMinutes,
  plannedMinutes,
}: Recap): Summary {
  if (loggedMinutes < plannedMinutes / 4) {
    return { kind: 'small' }
  }
  if (days.length < 7) {
    return { kind: 'short' }
  }
  const gap = (area: RecapArea) => area.loggedMinutes - area.plannedMinutes
  const planned = areas
    .filter(({ points }) => points > 0)
    .sort((a, b) => gap(b) - gap(a))
  const over = planned[0]
  const under = planned.at(-1)
  return over &&
    under &&
    gap(over) > 0 &&
    under.loggedMinutes < under.plannedMinutes * 0.75
    ? { kind: 'shift', over, under }
    : { kind: 'close' }
}

/** The recap from the day a new user joined on: the days before it were never theirs. */
export const recapFrom = (recap: Recap, day: string): Recap => ({
  ...recap,
  days: recap.days.filter(({ date, minutes }) => date >= day || minutes > 0),
})

/** What each area of the week had before its day at `index`. */
export function loggedBefore(
  { areas, days }: Recap,
  index: number,
): Record<string, number> {
  const logged = Object.fromEntries(areas.map(({ id }) => [id, 0]))
  for (const { id, minutes } of days.slice(0, index).flatMap((d) => d.areas)) {
    logged[id] = (logged[id] ?? 0) + minutes
  }
  return logged
}
