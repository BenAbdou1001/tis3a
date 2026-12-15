import type { LocationPlaceDto, LocationPreviewDto } from '@tis3a/contracts'

export const placeFixture = (
  overrides: Partial<LocationPlaceDto> = {},
): LocationPlaceDto => ({
  displayName: 'الجزائر، الجزائر',
  city: 'الجزائر',
  country: 'الجزائر',
  countryCode: 'DZ',
  lat: 36.7538,
  lng: 3.0588,
  timezone: 'Africa/Algiers',
  ...overrides,
})

export const previewFixture = (
  overrides: Partial<LocationPreviewDto> = {},
): LocationPreviewDto => ({
  method: 'isna',
  methodLabel: 'Islamic Society of North America',
  times: {
    fajr: '06:15',
    dhuhr: '12:09',
    asr: '14:22',
    maghrib: '17:05',
    isha: '18:30',
  },
  ...overrides,
})
