import { PRAYERS } from '@tis3a/contracts'
import type {
  LocationPlaceDto,
  LocationPreviewDto,
  MeLocationInput,
} from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import type { Place, PrayerPreview } from '../types'

const round5 = (value: number) => Math.round(value * 1e5) / 1e5

export const toPlace = (dto: LocationPlaceDto): Place => ({
  key: `${dto.lat},${dto.lng}`,
  label: [dto.city, dto.country]
    .filter(Boolean)
    .join(t('common.listSeparator')),
  city: dto.city,
  countryCode: dto.countryCode,
  lat: dto.lat,
  lng: dto.lng,
  timezone: dto.timezone,
})

/** The five times in prayer order, whatever order the object had. */
export const toPrayerPreview = (dto: LocationPreviewDto): PrayerPreview => ({
  methodLabel: dto.methodLabel,
  rows: PRAYERS.map((prayer) => ({ prayer, time: dto.times[prayer] })),
})

/** The body of `PUT /v1/me/settings`: the API takes coordinates rounded to 5 decimals. */
export const toLocationInput = (place: Place): MeLocationInput => ({
  lat: round5(place.lat),
  lng: round5(place.lng),
  city: place.city,
  countryCode: place.countryCode,
  timezone: place.timezone,
})
