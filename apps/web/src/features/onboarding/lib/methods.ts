import { CALC_METHODS } from '@tis3a/contracts'
import type { CalcMethod } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'

/** The method new accounts start on (domain-rules). */
export const DEFAULT_METHOD: CalcMethod = 'isna'

export const methodOptions = () =>
  CALC_METHODS.map((method) => ({
    value: method,
    label: t(`onboarding.methods.${method}`),
  }))
