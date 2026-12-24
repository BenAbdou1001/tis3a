import { CALC_METHODS, HIGH_LAT_RULES, MADHABS } from '@tis3a/contracts'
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

export const WEEKLY_TARGET = { minHours: 1, maxHours: 70, stepHours: 0.5 }
