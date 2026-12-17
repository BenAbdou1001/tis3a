import { CALC_METHODS, HIGH_LAT_RULES, MADHABS, THEMES } from '@tis3a/contracts'
import type { Weekday } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'

export const methodOptions = () =>
  CALC_METHODS.map((value) => ({
    value,
    label: t(`onboarding.methods.${value}`),
  }))

export const madhabOptions = () =>
  MADHABS.map((value) => ({
    value,
    label: t(`settings.location.madhabs.${value}`),
  }))

export const highLatOptions = () =>
  HIGH_LAT_RULES.map((value) => ({
    value,
    label: t(`settings.location.highLatRules.${value}`),
  }))

export const themeOptions = () =>
  THEMES.map((value) => ({
    value,
    label: t(`settings.account.themes.${value}`),
  }))

/** Saturday first, then the week in order (0 = Monday … 6 = Sunday): how the row reads right to left. */
const WEEK_ORDER: readonly Weekday[] = [5, 6, 0, 1, 2, 3, 4]

export const weekStartOptions = () =>
  WEEK_ORDER.map((day) => ({
    value: String(day),
    label: t(`settings.week.days.${day}`),
  }))

export const WEEKLY_TARGET = { minHours: 1, maxHours: 70, stepHours: 0.5 }
