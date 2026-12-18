import { describe, expect, it } from 'vitest'
import {
  addDays,
  allocateBlocks,
  nextSwatch,
  plannedMinutes,
  totalPoints,
} from '@/features/plans/lib/allocation'
import type { PreviewBlock } from '@/features/plans/types'

const block = (
  name: PreviewBlock['name'],
  start: string,
  durationMinutes: number,
): PreviewBlock => ({ name, start, end: start, durationMinutes })

describe('plannedMinutes', () => {
  it('rounds points ÷ 9 × target to the nearest 30 minutes', () => {
    expect(plannedMinutes(9, 1140)).toBe(1140)
    expect(plannedMinutes(3, 1140)).toBe(390) // 380 → 390
    expect(plannedMinutes(1, 1140)).toBe(120) // 126.7 → 120
    expect(plannedMinutes(0, 1140)).toBe(0)
  })
})

describe('totalPoints', () => {
  it('sums every value', () => {
    expect(totalPoints({ a: 4, b: 5 })).toBe(9)
    expect(totalPoints({})).toBe(0)
  })
})

describe('addDays', () => {
  it('moves across months and back', () => {
    expect(addDays('2026-12-28', 6)).toBe('2027-01-03')
    expect(addDays('2026-12-21', -7)).toBe('2026-12-14')
  })
})

describe('allocateBlocks', () => {
  const blocks = [
    block('after_fajr', '06:30', 90),
    block('before_dhuhr', '08:00', 120),
    block('after_maghrib', '18:00', 60),
  ]

  it('gives the longest block to the area with the most points first', () => {
    const owners = allocateBlocks(blocks, [
      { key: 'a', points: 3 },
      { key: 'b', points: 6 },
    ])
    expect(owners.get('before_dhuhr')).toBe('b')
    expect(owners.get('after_fajr')).toBe('a')
    expect(owners.get('after_maghrib')).toBe('b')
  })

  it('gives nothing to 0-point areas and keeps the list order on a tie', () => {
    const owners = allocateBlocks(blocks, [
      { key: 'zero', points: 0 },
      { key: 'a', points: 4 },
      { key: 'b', points: 4 },
    ])
    expect([...owners.values()]).not.toContain('zero')
    expect(owners.get('before_dhuhr')).toBe('a')
  })

  it('breaks a length tie by the earlier start', () => {
    const owners = allocateBlocks(
      [block('after_isha', '20:00', 60), block('after_fajr', '06:00', 60)],
      [
        { key: 'a', points: 5 },
        { key: 'b', points: 4 },
      ],
    )
    expect(owners.get('after_fajr')).toBe('a')
    expect(owners.get('after_isha')).toBe('b')
  })

  it('places nothing without points', () => {
    expect(allocateBlocks(blocks, [{ key: 'a', points: 0 }]).size).toBe(0)
  })
})

describe('nextSwatch', () => {
  it('takes the first unused swatch, then repeats in order', () => {
    expect(nextSwatch(['violet', 'slate'])).toBe('ochre')
    expect(
      nextSwatch([
        'violet',
        'slate',
        'ochre',
        'rose',
        'forest',
        'teal',
        'brick',
        'khaki',
      ]),
    ).toBe('violet')
  })

  it('takes the least used swatch once all are used, as the server does', () => {
    expect(
      nextSwatch([
        'violet',
        'violet',
        'slate',
        'ochre',
        'rose',
        'forest',
        'teal',
        'brick',
        'khaki',
      ]),
    ).toBe('slate')
  })
})
