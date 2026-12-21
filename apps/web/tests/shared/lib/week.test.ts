import type { Weekday } from '@tis3a/contracts'
import { describe, expect, it } from 'vitest'
import {
  addDays,
  adjacentPlannableWeek,
  adjacentWeek,
  currentWeekStart,
  minuteIn,
  weekLength,
  weekOf,
  wrapUpWeekStart,
} from '@/shared/lib/week'

const cal = (weekStartDow: Weekday) => ({ weekStartDow, weekStartNext: null })
// Monday weeks until Saturday 26 December 2026, Saturday weeks from it: 21–25 December is the short week.
const CHANGING = {
  weekStartDow: 0,
  weekStartNext: { dow: 5, from: '2026-12-26' },
} as const

// Friday 18 December 2026, 10:00 UTC.
const FRIDAY = new Date('2026-12-18T10:00:00Z')

describe('currentWeekStart', () => {
  it('goes back to the Monday of the week (0 = Monday)', () => {
    expect(currentWeekStart('Africa/Algiers', cal(0), FRIDAY)).toBe(
      '2026-12-14',
    )
  })

  it('goes back to the Saturday or Sunday the user picked', () => {
    expect(currentWeekStart('Africa/Algiers', cal(5), FRIDAY)).toBe(
      '2026-12-12',
    )
    expect(currentWeekStart('Africa/Algiers', cal(6), FRIDAY)).toBe(
      '2026-12-13',
    )
  })

  it('is today when today is the first day of the week', () => {
    expect(currentWeekStart('Africa/Algiers', cal(4), FRIDAY)).toBe(
      '2026-12-18',
    )
  })

  it('counts from the date at the place, not on this machine', () => {
    // 23:00 UTC on Sunday is still Sunday in Abidjan (UTC+0), already Monday in Kiritimati (UTC+14).
    const sundayNight = new Date('2026-12-20T23:00:00Z')
    expect(currentWeekStart('Africa/Abidjan', cal(0), sundayNight)).toBe(
      '2026-12-14',
    )
    expect(currentWeekStart('Pacific/Kiritimati', cal(0), sundayNight)).toBe(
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

describe('weekOf', () => {
  it('gives the seven days holding a date', () => {
    expect(weekOf('2026-12-18', cal(0))).toEqual({
      start: '2026-12-14',
      end: '2026-12-20',
    })
  })

  it('ends the last week before a week-start change the day before it applies', () => {
    expect(weekOf('2026-12-18', CHANGING)).toEqual({
      start: '2026-12-14',
      end: '2026-12-20',
    })
    expect(weekOf('2026-12-23', CHANGING)).toEqual({
      start: '2026-12-21',
      end: '2026-12-25',
    })
    expect(weekLength(weekOf('2026-12-23', CHANGING))).toBe(5)
    expect(weekOf('2026-12-30', CHANGING)).toEqual({
      start: '2026-12-26',
      end: '2027-01-01',
    })
  })

  it('steps to the short week, and over it when planning', () => {
    expect(adjacentWeek('2026-12-14', CHANGING, 1).start).toBe('2026-12-21')
    expect(adjacentPlannableWeek('2026-12-14', CHANGING, 1).start).toBe(
      '2026-12-26',
    )
    expect(adjacentWeek('2026-12-26', CHANGING, -1).start).toBe('2026-12-21')
    expect(adjacentPlannableWeek('2026-12-26', CHANGING, -1).start).toBe(
      '2026-12-14',
    )
  })
})

describe('wrapUpWeekStart', () => {
  it('closes this week while last week is wrapped', () => {
    expect(wrapUpWeekStart('2026-12-20', cal(0), false)).toBe('2026-12-14')
  })

  it('closes last week first while it is still open', () => {
    expect(wrapUpWeekStart('2026-12-22', cal(0), true)).toBe('2026-12-14')
  })

  it('closes the planned week before the short week while it is open', () => {
    expect(wrapUpWeekStart('2026-12-27', CHANGING, true)).toBe('2026-12-14')
  })
})
