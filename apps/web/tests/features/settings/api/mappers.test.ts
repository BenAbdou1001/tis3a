import { describe, expect, it } from 'vitest'
import type { DayDto } from '@tis3a/contracts'
import {
  hoursPerPoint,
  modeToTheme,
  needsHighLatitudeRule,
  themeToMode,
  toBlockRows,
  toLocationInput,
  toPrayerRows,
  toSettingsView,
  withBlockType,
} from '@/features/settings/api/mappers'
import { meFixture } from '../../../mocks/fixtures/auth'

const day: DayDto = {
  date: '2026-12-15',
  timezone: 'Africa/Algiers',
  adjusted: false,
  prayers: [
    { name: 'isha', time: '18:30', at: '2026-12-15T17:30:00Z' },
    { name: 'fajr', time: '06:15', at: '2026-12-15T05:15:00Z' },
  ],
  blocks: [
    {
      name: 'after_fajr',
      start: '06:45',
      end: '10:00',
      durationMinutes: 195,
      type: 'focus',
      exists: true,
    },
    {
      name: 'before_dhuhr',
      start: '',
      end: '',
      durationMinutes: 0,
      type: 'rest',
      exists: false,
    },
  ],
}

describe('toSettingsView', () => {
  it('flattens the user and their settings', () => {
    const view = toSettingsView(meFixture({ displayName: 'سلمى' }))
    expect(view).toMatchObject({
      name: 'سلمى',
      email: 'salma@example.com',
      calcMethod: 'mwl',
      weekStartDow: 0,
      weeklyTargetMinutes: 1140,
    })
  })
})

describe('toPrayerRows', () => {
  it('lists the prayers in prayer order and skips the missing ones', () => {
    expect(toPrayerRows(day)).toEqual([
      { prayer: 'fajr', time: '06:15' },
      { prayer: 'isha', time: '18:30' },
    ])
  })
})

describe('toBlockRows', () => {
  it('gives ten rows in day order; the settings decide the type, a dropped block has no times', () => {
    const rows = toBlockRows(day, [{ block: 'after_fajr', type: 'rest' }])
    expect(rows).toHaveLength(10)
    expect(rows[0]?.block).toBe('before_fajr')
    expect(rows[1]).toEqual({
      block: 'after_fajr',
      start: '06:45',
      end: '10:00',
      exists: true,
      type: 'rest',
    })
    expect(rows[2]).toMatchObject({
      block: 'before_dhuhr',
      start: '',
      exists: false,
      type: 'rest',
    })
  })
})

describe('withBlockType', () => {
  it('keeps all ten blocks and changes only one', () => {
    const next = withBlockType([{ block: 'after_fajr', type: 'focus' }], {
      block: 'after_fajr',
      type: 'rest',
    })
    expect(next).toHaveLength(10)
    expect(next.find((entry) => entry.block === 'after_fajr')?.type).toBe(
      'rest',
    )
  })
})

describe('needsHighLatitudeRule', () => {
  it('is true only beyond 48 degrees, north or south', () => {
    expect(needsHighLatitudeRule(59.91)).toBe(true)
    expect(needsHighLatitudeRule(-55)).toBe(true)
    expect(needsHighLatitudeRule(36.75)).toBe(false)
    expect(needsHighLatitudeRule(48)).toBe(false)
    expect(needsHighLatitudeRule(null)).toBe(false)
  })
})

describe('hoursPerPoint', () => {
  it('is the target over nine points, to one decimal', () => {
    expect(hoursPerPoint(1140)).toBe('2.1')
    expect(hoursPerPoint(540)).toBe('1')
  })
})

describe('theme mapping', () => {
  it('maps the stored mode to the API value and back', () => {
    expect(modeToTheme('auto')).toBe('system')
    expect(themeToMode('system')).toBe('auto')
    expect(themeToMode('dark')).toBe('dark')
  })
})

describe('toLocationInput', () => {
  it('rounds coordinates to five decimals', () => {
    const input = toLocationInput({
      key: 'k',
      label: 'l',
      city: 'Oslo',
      countryCode: 'NO',
      lat: 59.913868123,
      lng: 10.752245987,
      timezone: 'Europe/Oslo',
    })
    expect(input.lat).toBe(59.91387)
    expect(input.lng).toBe(10.75225)
  })
})
