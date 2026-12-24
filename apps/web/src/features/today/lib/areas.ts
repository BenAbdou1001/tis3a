import type { TodayArea, TodayView } from '../types'

export interface AreaToday extends TodayArea {
  /** Minutes logged today. */
  minutes: number
}

/**
 * The areas in the order Today offers them: the plan's for now first, then the user's own order. Each with today's
 * minutes. An offer only: nothing is ever chosen for the user.
 */
export function offeredAreas(view: TodayView, areas: TodayArea[]): AreaToday[] {
  const rank = (id: string) => {
    const index = view.suggestedAreaIds.indexOf(id)
    return index === -1 ? Infinity : index
  }
  return areas
    .map((area) => ({
      ...area,
      minutes: view.sessions
        .filter((session) => session.areaId === area.id)
        .reduce((sum, session) => sum + session.minutes, 0),
    }))
    .sort((a, b) => {
      const [x, y] = [rank(a.id), rank(b.id)]
      // Equal ranks (Infinity included) keep the user's order: the sort is stable.
      return x === y ? 0 : x - y
    })
}
