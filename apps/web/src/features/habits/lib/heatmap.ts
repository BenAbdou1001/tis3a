import type { HabitHistoryDay } from '../types'

/**
 * This week and the 51 full weeks before it. A 53rd column would hold only the one or two oldest days of the 365, a
 * lone square at the edge, so those days are left out of the grid (the summary still counts them).
 */
export const HEAT_COLUMNS = 52

/** Shade of a done day by its streak at that date: 1, 7, 14 and 21+ days (FR-01). 0 = not done. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4

export interface HeatCell {
  date: string
  /** 0 = the first day of the user's week. */
  row: number
  /** 0 = the oldest full week, 51 = this week. */
  column: number
  level: HeatLevel
  late: boolean
  /** A forgiven miss: a rest day, outlined. */
  forgiven: boolean
}

const DAY_MS = 86_400_000
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS

export const heatLevel = (day: HabitHistoryDay): HeatLevel => {
  if (!day.done) {
    return 0
  }
  const run = day.streakAtDate
  return run >= 21 ? 4 : run >= 14 ? 3 : run >= 7 ? 2 : 1
}

/**
 * Places each day of the history in the grid: one column per week from the user's week start (`weekStart`, the first
 * day of this week), this week last. Days after today have no cell; days before the oldest full week are dropped.
 */
export function heatCells(
  history: HabitHistoryDay[],
  weekStart: string,
): HeatCell[] {
  const start = dayNumber(weekStart)
  return history
    .map((day) => {
      const offset = dayNumber(day.date) - start
      const week = Math.floor(offset / 7)
      return {
        date: day.date,
        row: offset - week * 7,
        column: HEAT_COLUMNS - 1 + week,
        level: heatLevel(day),
        late: day.late,
        forgiven: day.forgiven,
      }
    })
    .filter((cell) => cell.column >= 0)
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

/** For the screen-reader summary: done days, of them late, and rest days, over the whole history. */
export function heatSummary(history: HabitHistoryDay[]) {
  return {
    done: history.filter((day) => day.done).length,
    late: history.filter((day) => day.done && day.late).length,
    rest: history.filter((day) => day.forgiven).length,
  }
}

/** Days the on-time line looks back over, today included: the window slipping uses (domain-rules). */
export const ON_TIME_DAYS = 7

/**
 * "في الوقت N من آخر M أيام": of the days done in the last 7 (M), those done in their window (N). `null` while none of
 * them is done, so the line shows from the first check-off.
 */
export function onTime(
  history: HabitHistoryDay[],
): { onTime: number; of: number } | null {
  const done = history.slice(-ON_TIME_DAYS).filter((day) => day.done)
  return done.length === 0
    ? null
    : { onTime: done.filter((day) => !day.late).length, of: done.length }
}
