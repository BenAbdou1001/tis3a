import type { HabitHistoryDay } from '../types'

/** Shade of a done day by its streak at that date: 1, 7, 14 and 21+ days (FR-01). 0 = not done. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4

export interface HeatCell {
  date: string
  /** 0 = the first day of the user's week. */
  row: number
  /** 0 = the week of the first day shown. */
  column: number
  level: HeatLevel
  late: boolean
  /** A forgiven miss: a rest day, outlined. */
  forgiven: boolean
}

const DAY_MS = 86_400_000
const dayIndex = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS

export const heatLevel = (day: HabitHistoryDay): HeatLevel => {
  if (!day.done) {
    return 0
  }
  const run = day.streakAtDate
  return run >= 21 ? 4 : run >= 14 ? 3 : run >= 7 ? 2 : 1
}

/**
 * Places the days in a grid, one column per week from the user's week start (`weekStart`, the first day of any of
 * their weeks). `days` are consecutive, oldest first.
 */
export function heatCells(
  days: HabitHistoryDay[],
  weekStart: string,
): HeatCell[] {
  const start = dayIndex(weekStart)
  const weekOf = (date: string) => Math.floor((dayIndex(date) - start) / 7)
  const first = days[0] ? weekOf(days[0].date) : 0
  return days.map((day) => ({
    date: day.date,
    row: dayIndex(day.date) - start - weekOf(day.date) * 7,
    column: weekOf(day.date) - first,
    level: heatLevel(day),
    late: day.late,
    forgiven: day.forgiven,
  }))
}

/** The first date shown in each column that starts a new month, for the month labels. */
export function monthStarts(
  cells: HeatCell[],
): { column: number; date: string }[] {
  const firstByColumn = new Map<number, string>()
  for (const cell of cells) {
    if (!firstByColumn.has(cell.column)) {
      firstByColumn.set(cell.column, cell.date)
    }
  }
  let lastMonth = ''
  return [...firstByColumn]
    .sort(([a], [b]) => a - b)
    .filter(([, date]) => {
      const month = date.slice(0, 7)
      const isNew = month !== lastMonth
      lastMonth = month
      return isNew
    })
    .map(([column, date]) => ({ column, date }))
}

/** For the screen-reader summary: done days, of them late, and rest days. */
export function heatSummary(days: HabitHistoryDay[]) {
  return {
    done: days.filter((day) => day.done).length,
    late: days.filter((day) => day.done && day.late).length,
    rest: days.filter((day) => day.forgiven).length,
  }
}
