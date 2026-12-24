import { describe, expect, it } from 'vitest'
import {
  countDays,
  isTooLong,
  presetRanges,
  rangeOf,
  rangeText,
} from '@/features/insights/lib/range'

const TODAY = '2026-12-20'

describe('rangeOf', () => {
  it('gives the last 30 days by default', () => {
    expect(rangeOf({}, TODAY)).toEqual({ from: '2026-11-21', to: TODAY })
  })

  it('starts three months and a year on the first of a month', () => {
    expect(rangeOf({ period: '3m' }, TODAY).from).toBe('2026-10-01')
    expect(rangeOf({ period: 'year' }, TODAY).from).toBe('2026-01-01')
    expect(rangeOf({ period: '3m' }, '2027-01-31').from).toBe('2026-11-01')
  })

  it('never asks for a year longer than the API serves', () => {
    expect(isTooLong(rangeOf({ period: 'year' }, '2028-12-31'))).toBe(false)
  })

  it('defaults a custom range to the last 14 days and orders its ends', () => {
    expect(rangeOf({ period: 'custom' }, TODAY)).toEqual({
      from: '2026-12-07',
      to: TODAY,
    })
    expect(
      rangeOf(
        { period: 'custom', from: '2026-12-10', to: '2026-12-01' },
        TODAY,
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

describe('presetRanges', () => {
  it('gives this month, last month and all the API serves', () => {
    const presets = presetRanges(TODAY)
    expect(presets.thisMonth).toEqual({ from: '2026-12-01', to: TODAY })
    expect(presets.lastMonth).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(countDays(presets.start.from, presets.start.to)).toBe(366)
  })

  it('gives the last whole Ramadan, not one still running', () => {
    // Umm al-Qura: Ramadan 1447 is 18 February to 19 March 2026; 1446 is 1 to 29 March 2025.
    const of1447 = { from: '2026-02-18', to: '2026-03-19' }
    expect(presetRanges(TODAY).ramadan).toEqual(of1447)
    expect(presetRanges('2026-03-20').ramadan).toEqual(of1447)
    expect(presetRanges('2026-03-10').ramadan).toEqual({
      from: '2025-03-01',
      to: '2025-03-29',
    })
  })
})

describe('rangeText', () => {
  it('adds the years only when they differ', () => {
    expect(rangeText({ from: '2026-12-07', to: TODAY })).toBe('7 – 20 ديسمبر')
    expect(rangeText({ from: TODAY, to: TODAY })).toBe('20 ديسمبر')
    expect(rangeText({ from: '2025-12-20', to: TODAY })).toBe(
      '20 ديسمبر 2025 – 20 ديسمبر 2026',
    )
  })
})
