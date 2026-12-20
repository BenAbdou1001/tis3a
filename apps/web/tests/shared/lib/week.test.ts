import { describe, expect, it } from 'vitest'
import {
  addDays,
  currentWeekStart,
  minuteIn,
  daysIntoWeek,
  wrapUpWeekStart,
} from '@/shared/lib/week'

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

describe('addDays', () => {
  it('moves across a month end, both ways', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30')
  })

  it('moves a whole week across a year end, and a week back', () => {
    expect(addDays('2026-12-28', 6)).toBe('2027-01-03')
    expect(addDays('2026-12-21', -7)).toBe('2026-12-14')
  })
})

describe('minuteIn', () => {
  it('reads the minute of the day at the place', () => {
    // 10:00 UTC is 11:00 in Algiers (UTC+1).
    expect(minuteIn('Africa/Algiers', FRIDAY)).toBe(660)
  })
})

describe('daysIntoWeek', () => {
  it('counts from the week start: Sunday is the last day of a Monday week', () => {
    expect(daysIntoWeek('2026-12-14', 0)).toBe(0)
    expect(daysIntoWeek('2026-12-20', 0)).toBe(6)
  })

  it('follows another week start day', () => {
    // Saturday weeks (5): Friday 25 December is the last day.
    expect(daysIntoWeek('2026-12-25', 5)).toBe(6)
    expect(daysIntoWeek('2026-12-19', 5)).toBe(0)
  })
})

describe('wrapUpWeekStart', () => {
  it('closes this week while last week is wrapped', () => {
    expect(wrapUpWeekStart('2026-12-20', 0, false)).toBe('2026-12-14')
  })

  it('closes last week first while it is still open', () => {
    expect(wrapUpWeekStart('2026-12-22', 0, true)).toBe('2026-12-14')
  })
})
