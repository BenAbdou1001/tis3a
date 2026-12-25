import { describe, expect, it } from 'vitest'
import {
  nextSwatch,
  placeSessions,
  plannedMinutes,
  totalPoints,
  weekTargetMinutes,
} from '@/features/plans/lib/allocation'

describe('plannedMinutes', () => {
  it('rounds points ÷ 9 × target to the nearest 30 minutes', () => {
    expect(plannedMinutes(9, 1140)).toBe(1140)
    expect(plannedMinutes(3, 1140)).toBe(390) // 380 → 390
    expect(plannedMinutes(1, 1140)).toBe(120) // 126.7 → 120
    expect(plannedMinutes(0, 1140)).toBe(0)
  })
})

describe('weekTargetMinutes', () => {
  it('gives a short week the share of its days, in 30-minute steps', () => {
    const week = (start: string) => ({ start, end: '2026-12-26' })
    expect(weekTargetMinutes(1140, week('2026-12-20'))).toBe(1140)
    expect(weekTargetMinutes(1140, week('2026-12-25'))).toBe(330) // 325.7 → 330
    expect(weekTargetMinutes(60, week('2026-12-26'))).toBe(30) // 8.6 → at least 30
  })
})

describe('totalPoints', () => {
  it('sums every value', () => {
    expect(totalPoints({ a: 4, b: 5 })).toBe(9)
    expect(totalPoints({})).toBe(0)
  })
})

describe('placeSessions', () => {
  // Algiers in winter: the default focus blocks. The API's spec checks the same week.
  const day = [
    { block: 'after_fajr', minutes: 293 },
    { block: 'before_dhuhr', minutes: 60 },
    { block: 'after_dhuhr', minutes: 73 },
    { block: 'after_asr', minutes: 64 },
    { block: 'after_maghrib', minutes: 58 },
  ] as const
  const week = Array.from({ length: 7 }, () => day)
  const areas = [
    { key: 'a', minutes: 510 },
    { key: 'b', minutes: 390 },
    { key: 'c', minutes: 240 },
  ]
  const minutesOf = (days: ReturnType<typeof placeSessions>, key: string) =>
    days
      .flatMap((slots) => [...slots.values()])
      .filter((slot) => slot.key === key)
      .reduce((sum, slot) => sum + slot.minutes, 0)

  it('adds up to the hours of each area, spread over the week', () => {
    const placed = placeSessions(week, areas)
    expect(areas.map(({ key }) => minutesOf(placed, key))).toEqual([
      510, 390, 240,
    ])
    expect(placed.map((slots) => slots.get('after_fajr')?.key)).toEqual([
      'a',
      'a',
      'b',
      'a',
      'b',
      'a',
      'c',
    ])
    const loads = placed.map((slots) =>
      [...slots.values()].reduce((sum, { minutes }) => sum + minutes, 0),
    )
    expect(Math.max(...loads) - Math.min(...loads)).toBeLessThanOrEqual(60)
    expect(
      placed.flatMap((slots) => [...slots.values()]).map((s) => s.minutes),
    ).toSatisfy((all: number[]) => all.every((m) => m <= 90))
  })

  it('makes sessions longer only when the week would not hold the hours', () => {
    const mornings = week.slice(0, 2).map((blocks) => blocks.slice(0, 1))
    const longest = (minutes: number) =>
      placeSessions(mornings, [{ key: 'a', minutes }]).map(
        (slots) => slots.get('after_fajr')?.minutes,
      )
    expect(longest(180)).toEqual([90, 90])
    expect(longest(300)).toEqual([150, 150])
    // Full: what does not fit is left out.
    expect(longest(1200)).toEqual([270, 270])
  })

  it('places nothing without hours, without days, or in less than 30 minutes', () => {
    const empty = placeSessions(week, [{ key: 'a', minutes: 0 }])
    expect(empty.every((slots) => slots.size === 0)).toBe(true)
    expect(placeSessions([], areas)).toEqual([])
    const short = [[{ block: 'after_asr' as const, minutes: 29 }]]
    expect(placeSessions(short, areas)[0]?.size).toBe(0)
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
