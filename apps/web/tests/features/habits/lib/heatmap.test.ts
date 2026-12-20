import { describe, expect, it } from 'vitest'
import type { HabitHistoryDayDto } from '@tis3a/contracts'
import {
  heatCells,
  heatLevel,
  heatSummary,
  monthStarts,
  onTime,
} from '@/features/habits/lib/heatmap'

const day = (
  date: string,
  overrides: Partial<HabitHistoryDayDto> = {},
): HabitHistoryDayDto => ({
  date,
  done: false,
  late: false,
  streakAtDate: 0,
  forgiven: false,
  ...overrides,
})

/** 365 days ending Sunday 20 December 2026, all missed. */
const year = () => {
  const end = Date.parse('2026-12-20T00:00:00Z')
  return Array.from({ length: 365 }, (_, i) =>
    day(new Date(end - (364 - i) * 86_400_000).toISOString().slice(0, 10)),
  )
}

describe('heatLevel', () => {
  it('shades a done day by its streak at 1, 7, 14 and 21 days; a miss stays empty', () => {
    const levels = [0, 1, 6, 7, 13, 14, 20, 21, 90].map((streakAtDate) =>
      heatLevel(day('2026-12-01', { done: true, streakAtDate })),
    )
    expect(levels).toEqual([1, 1, 1, 2, 2, 3, 3, 4, 4])
    expect(heatLevel(day('2026-12-01', { streakAtDate: 30 }))).toBe(0)
  })
})

describe('heatCells', () => {
  it('puts this week last and each day in its row from the week start', () => {
    // Week starts Monday 14 December; today is Sunday 20 December.
    const cells = heatCells(year(), '2026-12-14')
    expect(cells.at(-1)).toMatchObject({
      date: '2026-12-20',
      column: 51,
      row: 6,
    })
    expect(cells.find((c) => c.date === '2026-12-14')).toMatchObject({
      column: 51,
      row: 0,
    })
    expect(cells.find((c) => c.date === '2026-12-13')).toMatchObject({
      column: 50,
      row: 6,
    })
  })

  it('shows full weeks only: no lone oldest day', () => {
    // 365 days ending on a Sunday are 52 weeks and 1 day: the extra day (Sunday 21 December 2025) is left out.
    const cells = heatCells(year(), '2026-12-14')
    expect(cells).toHaveLength(52 * 7)
    expect(cells[0]).toMatchObject({ date: '2025-12-22', column: 0, row: 0 })
    const perColumn = new Map<number, number>()
    for (const cell of cells) {
      perColumn.set(cell.column, (perColumn.get(cell.column) ?? 0) + 1)
    }
    expect([...perColumn.values()].every((days) => days === 7)).toBe(true)
  })

  it('keeps a week starting on another day', () => {
    // Saturday week start: Saturday 19 December opens this week.
    const cells = heatCells(year(), '2026-12-19')
    expect(cells.at(-1)).toMatchObject({ column: 51, row: 1 })
    expect(cells[0]).toMatchObject({ column: 0, row: 0 })
    expect(cells.find((c) => c.date === '2026-12-18')).toMatchObject({
      column: 50,
      row: 6,
    })
  })
})

describe('monthStarts', () => {
  it('labels the first column of each month once', () => {
    const labels = monthStarts(heatCells(year(), '2026-12-14'))
    expect(labels).toHaveLength(13)
    expect(labels[0]?.column).toBe(0)
    expect(labels.at(-1)?.date.slice(0, 7)).toBe('2026-12')
  })
})

describe('heatSummary', () => {
  it('counts done, late and rest days', () => {
    expect(
      heatSummary([
        day('2026-12-18', { done: true }),
        day('2026-12-19', { done: true, late: true }),
        day('2026-12-20', { forgiven: true }),
      ]),
    ).toEqual({ done: 2, late: 1, rest: 1 })
  })
})

describe('onTime', () => {
  it('shows nothing until one of the last 7 days is done', () => {
    expect(onTime(year())).toBeNull()
  })

  it('counts the days done in the last 7 and those on time, nothing older', () => {
    const history = year()
    history[364 - 7] = day('2026-12-13', { done: true })
    expect(onTime(history)).toBeNull()
    history[364] = day('2026-12-20', { done: true, late: true })
    history[363] = day('2026-12-19', { done: true })
    expect(onTime(history)).toEqual({ onTime: 1, of: 2 })
  })
})
