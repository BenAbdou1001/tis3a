import { describe, expect, it } from 'vitest'
import {
  toLocationInput,
  toPlace,
  toPrayerPreview,
} from '@/features/onboarding/api/mappers'
import { placeFixture, previewFixture } from '../../../mocks/fixtures/locations'

describe('toPlace', () => {
  it('labels the place "city، country" and keys it by its coordinates', () => {
    expect(toPlace(placeFixture())).toMatchObject({
      key: '36.7538,3.0588',
      label: 'الجزائر، الجزائر',
      city: 'الجزائر',
      countryCode: 'DZ',
      timezone: 'Africa/Algiers',
    })
  })
})

describe('toPrayerPreview', () => {
  it('lists the five times in prayer order', () => {
    const { rows, methodLabel } = toPrayerPreview(
      previewFixture({
        times: {
          isha: '19:10',
          asr: '14:22',
          fajr: '06:15',
          maghrib: '17:05',
          dhuhr: '12:09',
        },
      }),
    )
    expect(rows.map((row) => row.prayer)).toEqual([
      'fajr',
      'dhuhr',
      'asr',
      'maghrib',
      'isha',
    ])
    expect(rows.map((row) => row.time)).toEqual([
      '06:15',
      '12:09',
      '14:22',
      '17:05',
      '19:10',
    ])
    expect(methodLabel).toBe('Islamic Society of North America')
  })
})

describe('toLocationInput', () => {
  it('sends the five location fields with coordinates rounded to 5 decimals', () => {
    const place = toPlace(placeFixture({ lat: 36.753768123, lng: 3.058756999 }))
    expect(toLocationInput(place)).toEqual({
      lat: 36.75377,
      lng: 3.05876,
      city: 'الجزائر',
      countryCode: 'DZ',
      timezone: 'Africa/Algiers',
    })
  })
})
