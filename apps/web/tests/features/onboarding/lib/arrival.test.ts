import { describe, expect, it } from 'vitest'
import { arrivalOf } from '@/features/onboarding/lib/arrival'
import type { SkyPrayer } from '@/shared/lib/sky'

const PRAYERS: SkyPrayer[] = [
  { name: 'fajr', minute: 375 },
  { name: 'dhuhr', minute: 729 },
  { name: 'asr', minute: 862 },
  { name: 'maghrib', minute: 1025 },
  { name: 'isha', minute: 1110 },
]

describe('arrivalOf', () => {
  it.each([
    [300, 'dawn'],
    [375, 'morning'],
    [800, 'noon'],
    [900, 'asr'],
    [1030, 'maghrib'],
    [1110, 'isha'],
  ])('names the part of the day at minute %i: %s', (minute, part) => {
    expect(arrivalOf('2026-12-23', minute, PRAYERS).part).toBe(part)
  })

  it.each([
    // Weeks start on Sunday.
    ['2026-12-20', 600, 7, null],
    ['2026-12-23', 900, 4, null],
    ['2026-12-26', 900, 1, null],
    // After Isha the day is over: the plan starts tomorrow.
    ['2026-12-23', 1200, 3, '2026-12-24'],
    ['2026-12-26', 1200, 0, '2026-12-27'],
  ])('on %s at %i leaves %i days', (date, minute, daysLeft, from) => {
    expect(arrivalOf(date, minute, PRAYERS)).toMatchObject({ daysLeft, from })
  })
})
