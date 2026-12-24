import { describe, expect, it } from 'vitest'
import type { HabitHistoryDayDto } from '@tis3a/contracts'
import {
  heatCells,
  heatLevel,
  heatSummary,
  monthStarts,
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
  it('puts each day in its week and in its row from the week start', () => {
    // Monday weeks; the 30 days start on Saturday 21 November.
    const cells = heatCells(year().slice(-30), '2026-12-14')
    expect(cells[0]).toMatchObject({ date: '2026-11-21', column: 0, row: 5 })
    expect(cells[2]).toMatchObject({ date: '2026-11-23', column: 1, row: 0 })
    expect(cells.at(-1)).toMatchObject({
      date: '2026-12-20',
      column: 4,
      row: 6,
    })
  })

  it('keeps a week starting on another day', () => {
    // Saturday weeks: 19 December opens this one.
    const cells = heatCells(year().slice(-9), '2026-12-19')
    expect(cells[0]).toMatchObject({ date: '2026-12-12', column: 0, row: 0 })
    expect(cells.at(-1)).toMatchObject({ column: 1, row: 1 })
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
