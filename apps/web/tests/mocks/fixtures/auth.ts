import type { ApiErrorBody, AuthSessionResponse, MeDto } from '@tis3a/contracts'

export const meFixture = (overrides: Partial<MeDto> = {}): MeDto => ({
  id: '0b9a6c1e-7d40-4a57-9d3b-2f6f3d2a8c11',
  email: 'salma@example.com',
  emailVerified: false,
  displayName: 'سلمى',
  avatarUrl: null,
  locale: 'ar',
  onboarded: false,
  hasPassword: true,
  hasGoogle: false,
  settings: {
    lat: null,
    lng: null,
    city: null,
    countryCode: null,
    timezone: null,
    calcMethod: 'mwl',
    madhab: 'shafi',
    highLatRule: 'middle_of_the_night',
    prayerOffsets: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    daysOff: [],
    weekStartDow: 0,
    weekStartNext: null,
    weeklyTargetMinutes: 1140,
    theme: 'system',
  },
  ...overrides,
})

export const sessionFixture = (
  overrides: Partial<MeDto> = {},
): { data: AuthSessionResponse } => ({
  data: { user: meFixture(overrides), tokens: null },
})

export const errorFixture = (
  module: string,
  statusCodeKey: string,
  metadata?: Record<string, unknown>,
): ApiErrorBody => ({
  statusCode: 51100,
  statusCodeKey,
  module,
  message: statusCodeKey,
  metadata,
})
