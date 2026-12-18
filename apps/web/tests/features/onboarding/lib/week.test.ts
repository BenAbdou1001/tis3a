import { describe, expect, it } from 'vitest'
import { currentWeekStart } from '@/features/onboarding/lib/week'

// Friday 18 December 2026, 10:00 UTC.
const FRIDAY = new Date('2026-12-18T10:00:00Z')

describe('currentWeekStart', () => {
  it('goes back to the Monday of the week (0 = Monday)', () => {
    expect(currentWeekStart('Africa/Algiers', 0, FRIDAY)).toBe('2026-12-14')
  })

  it('goes back to the Saturday or Sunday the user picked', () => {
    expect(currentWeekStart('Africa/Algiers', 5, FRIDAY)).toBe('2026-12-12')
    expect(currentWeekStart('Africa/Algiers', 6, FRIDAY)).toBe('2026-12-13')
  })

  it('is today when today is the first day of the week', () => {
    expect(currentWeekStart('Africa/Algiers', 4, FRIDAY)).toBe('2026-12-18')
  })

  it('counts from the date at the place, not on this machine', () => {
    // 23:00 UTC on Sunday is still Sunday in Abidjan (UTC+0), already Monday in Kiritimati (UTC+14).
    const sundayNight = new Date('2026-12-20T23:00:00Z')
    expect(currentWeekStart('Africa/Abidjan', 0, sundayNight)).toBe(
      '2026-12-14',
    )
    expect(currentWeekStart('Pacific/Kiritimati', 0, sundayNight)).toBe(
      '2026-12-21',
    )
  })
})
