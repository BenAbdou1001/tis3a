import { describe, expect, it } from 'vitest'
import {
  dayMonth,
  dayNumber,
  dayRange,
  duration,
  fullDate,
  hm,
  hmIn,
  localDateIn,
  relativeMinutes,
  weekdayLetter,
  weekdayName,
} from '@/shared/lib/date'

describe('hm', () => {
  it.each([
    [0, '00:00'],
    [5, '00:05'],
    [545, '09:05'],
    [1105, '18:25'],
    [1440, '24:00'],
  ])('prints minute %i as %s', (minute, expected) => {
    expect(hm(minute)).toBe(expected)
  })
})

describe('duration', () => {
  it.each([
    [0, '0 د'],
    [45, '45 د'],
    [60, '1 س'],
    [90, '1 س 30 د'],
    [150, '2 س 30 د'],
  ])('prints %i minutes as %s', (minutes, expected) => {
    expect(duration(minutes)).toBe(expected)
  })
})

describe('dates', () => {
  it('prints a range once per month', () => {
    expect(dayRange('2026-12-21', '2026-12-27')).toBe('21 – 27 ديسمبر')
    expect(dayRange('2026-12-28', '2027-01-03')).toBe('28 ديسمبر – 3 يناير')
  })

  it('shortens a day to its letter and its number', () => {
    expect(weekdayLetter('2026-12-09')).toBe('ر')
    expect(dayNumber('2026-12-09')).toBe(9)
  })

  // 2026-12-09 is a Wednesday.
  it('names the weekday', () => {
    expect(weekdayName('2026-12-09')).toBe('الأربعاء')
  })

  it('prints day and month with Latin digits', () => {
    expect(dayMonth('2026-12-09')).toBe('9 ديسمبر')
  })

  it('prints the full date with Latin digits', () => {
    expect(fullDate('2026-12-09')).toBe('الأربعاء، 9 ديسمبر 2026')
  })

  it('takes a Date at UTC midnight as well as a string', () => {
    expect(fullDate(new Date('2026-12-31'))).toBe('الخميس، 31 ديسمبر 2026')
  })
})

describe('relativeMinutes', () => {
  it('reads "بعد 5 دقائق" with Latin digits', () => {
    expect(relativeMinutes(5)).toBe('بعد 5 دقائق')
  })
})

describe('localDateIn', () => {
  it('reads the day at the place, not on this machine', () => {
    const instant = new Date('2026-12-09T23:30:00Z')
    expect(localDateIn('Africa/Algiers', instant)).toBe('2026-12-10')
    expect(localDateIn('America/New_York', instant)).toBe('2026-12-09')
  })
})

describe('hmIn', () => {
  it('reads an instant at a place, 24-hour with Latin digits', () => {
    expect(hmIn('Africa/Algiers', '2026-12-17T17:30:00Z')).toBe('18:30')
    expect(hmIn('Asia/Riyadh', '2026-12-17T21:05:00Z')).toBe('00:05')
  })
})
