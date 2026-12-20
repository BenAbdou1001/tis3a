import { describe, expect, it } from 'vitest'
import { countDays, isTooLong, rangeOf } from '@/features/insights/lib/range'

// Sunday 2026-12-20, weeks starting Monday (weekStartDow 0).
const TODAY = '2026-12-20'

describe('rangeOf', () => {
  it('gives this week by default', () => {
    expect(rangeOf({}, TODAY, 0)).toEqual({
      from: '2026-12-14',
      to: '2026-12-20',
    })
  })

  it('follows the week start day', () => {
    // Saturday start (5): the week holding Sunday 20 began on Saturday 19.
    expect(rangeOf({ period: 'week' }, TODAY, 5)).toEqual({
      from: '2026-12-19',
      to: '2026-12-25',
    })
  })

  it('gives last week and the last 30 days', () => {
    expect(rangeOf({ period: 'lastWeek' }, TODAY, 0)).toEqual({
      from: '2026-12-07',
      to: '2026-12-13',
    })
    expect(rangeOf({ period: '30d' }, TODAY, 0)).toEqual({
      from: '2026-11-21',
      to: TODAY,
    })
  })

  it('defaults a custom range to the last 14 days and orders its ends', () => {
    expect(rangeOf({ period: 'custom' }, TODAY, 0)).toEqual({
      from: '2026-12-07',
      to: TODAY,
    })
    expect(
      rangeOf(
        { period: 'custom', from: '2026-12-10', to: '2026-12-01' },
        TODAY,
        0,
      ),
    ).toEqual({ from: '2026-12-01', to: '2026-12-10' })
  })
})

describe('isTooLong', () => {
  it('allows 366 days and refuses 367', () => {
    expect(countDays('2026-01-01', '2026-01-01')).toBe(1)
    expect(isTooLong({ from: '2025-12-20', to: '2026-12-20' })).toBe(false)
    expect(isTooLong({ from: '2025-12-19', to: '2026-12-20' })).toBe(true)
  })
})
