import { describe, expect, it } from 'vitest'
import { weekNumber } from '@/features/week/lib/week-number'

describe('weekNumber', () => {
  it('numbers a Monday week as ISO 8601 does', () => {
    expect(weekNumber('2025-06-30')).toBe(27)
    expect(weekNumber('2026-12-14')).toBe(51)
  })

  it('gives week 1 to the week holding 4 January, across the year end', () => {
    expect(weekNumber('2025-12-29')).toBe(1)
    expect(weekNumber('2026-12-28')).toBe(53)
  })

  it('numbers a Sunday or Saturday week by its middle', () => {
    expect(weekNumber('2026-12-13')).toBe(51)
    expect(weekNumber('2026-12-19')).toBe(52)
  })
})
