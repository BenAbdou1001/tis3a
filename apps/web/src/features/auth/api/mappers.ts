import type { MeDto } from '@tis3a/contracts'
import { errorMessage, t } from '@/shared/i18n/t'
import { ApiError } from '@/shared/types'
import type { FormFailure, SignedInDestination } from '../types'

export const toDestination = (
  user: Pick<MeDto, 'onboarded'>,
  next?: string,
): SignedInDestination => (user.onboarded ? (next ?? '/today') : '/onboarding')

/** The emailed link is unknown, expired or already used. */
export const isTokenInvalid = (error: unknown): boolean =>
  error instanceof ApiError &&
  error.module === 'auth' &&
  error.statusCodeKey === 'tokenInvalid'

/** The API error as the message to show: field-level for a taken email or a wrong current password, the minutes left when throttled. */
export function toFormFailure(error: unknown): FormFailure {
  if (error instanceof ApiError) {
    if (error.module === 'users' && error.statusCodeKey === 'emailTaken') {
      return { field: 'email', message: t('errors.users.emailTaken') }
    }
    if (
      error.module === 'auth' &&
      error.statusCodeKey === 'passwordIncorrect'
    ) {
      return { field: 'current', message: t('errors.auth.passwordIncorrect') }
    }
    if (error.module === 'auth' && error.statusCodeKey === 'tooManyAttempts') {
      const seconds = Number(error.metadata?.retryAfterSeconds)
      const minutes = Number.isFinite(seconds) ? Math.ceil(seconds / 60) : 1
      return {
        field: null,
        message: t('errors.auth.tooManyAttempts', {
          count: Math.max(1, minutes),
        }),
      }
    }
  }
  return { field: null, message: errorMessage(error) }
}
