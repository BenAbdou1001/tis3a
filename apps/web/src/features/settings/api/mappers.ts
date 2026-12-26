import { BLOCKS } from '@tis3a/contracts'
import type {
  BlockSettingDto,
  DayDto,
  LocationPlaceDto,
  MeDto,
  MeLocationInput,
  Theme,
} from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { localDateIn } from '@/shared/lib/date'
import type { ThemeMode } from '@/shared/lib/theme'
import type { BlockRow, Place, SettingsView } from '../types'

const round5 = (value: number) => Math.round(value * 1e5) / 1e5

/** Beyond this latitude the sun may not reach the twilight angles, so the high-latitude rule matters. */
export const HIGH_LATITUDE = 48

/** The day a week-start change applies from, while that day is still to come. */
const waitingFrom = ({
  weekStartNext,
  timezone,
}: MeDto['settings']): string | null =>
  weekStartNext && timezone && localDateIn(timezone) < weekStartNext.from
    ? weekStartNext.from
    : null

export const toSettingsView = (dto: MeDto): SettingsView => ({
  name: dto.displayName,
  avatarUrl: dto.avatarUrl,
  email: dto.email,
  emailVerified: dto.emailVerified,
  hasPassword: dto.hasPassword,
  hasGoogle: dto.hasGoogle,
  city: dto.settings.city,
  lat: dto.settings.lat,
  timezone: dto.settings.timezone,
  calcMethod: dto.settings.calcMethod,
  madhab: dto.settings.madhab,
  highLatRule: dto.settings.highLatRule,
  prayerOffsets: dto.settings.prayerOffsets,
  daysOff: dto.settings.daysOff,
  weekStartDow: dto.settings.weekStartNext?.dow ?? dto.settings.weekStartDow,
  weekStartFrom: waitingFrom(dto.settings),
  weeklyTargetMinutes: dto.settings.weeklyTargetMinutes,
  theme: dto.settings.theme,
})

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

/** The body of `PUT /v1/me/settings`: the API takes coordinates rounded to 5 decimals. */
export const toLocationInput = (place: Place): MeLocationInput => ({
  lat: round5(place.lat),
  lng: round5(place.lng),
  city: place.city,
  countryCode: place.countryCode,
  timezone: place.timezone,
})

/**
 * The ten blocks in day order. The time comes from today's day, the type from the user's block settings (the
 * settings win: they move first when a toggle is saved).
 */
export const toBlockRows = (
  day: DayDto,
  settings: readonly BlockSettingDto[],
): BlockRow[] =>
  BLOCKS.map((block) => {
    const today = day.blocks.find((entry) => entry.name === block)
    const exists = today?.exists ?? false
    return {
      block,
      start: exists && today ? today.start : '',
      end: exists && today ? today.end : '',
      exists,
      type:
        settings.find((entry) => entry.block === block)?.type ??
        today?.type ??
        'focus',
    }
  })

/** The full body of `PUT /v1/blocks/settings`: all ten blocks, one of them changed. */
export const withBlockType = (
  settings: readonly BlockSettingDto[],
  changed: BlockSettingDto,
): BlockSettingDto[] =>
  BLOCKS.map((block) =>
    block === changed.block
      ? changed
      : (settings.find((entry) => entry.block === block) ?? {
          block,
          type: 'focus',
        }),
  )

export const needsHighLatitudeRule = (lat: number | null): boolean =>
  lat !== null && Math.abs(lat) > HIGH_LATITUDE

/** Hours of focus one of the nine points is worth, to one decimal ("2.1"). */
export const hoursPerPoint = (weeklyTargetMinutes: number): string =>
  String(Math.round((weeklyTargetMinutes / 9 / 60) * 10) / 10)

export const themeToMode = (theme: Theme): ThemeMode =>
  theme === 'system' ? 'auto' : theme

export const modeToTheme = (mode: ThemeMode): Theme =>
  mode === 'auto' ? 'system' : mode
