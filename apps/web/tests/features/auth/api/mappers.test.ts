import { describe, expect, it } from 'vitest'
import {
  isTokenInvalid,
  toDestination,
  toFormFailure,
} from '@/features/auth/api/mappers'
import { ApiError } from '@/shared/types'

const apiError = (
  status: number,
  module: string,
  statusCodeKey: string,
  metadata?: Record<string, unknown>,
) => new ApiError(status, 'x', { module, statusCodeKey, metadata })

describe('toDestination', () => {
  it('sends a first-run user to onboarding and a returning one to Today', () => {
    expect(toDestination({ onboarded: false })).toBe('/onboarding')
    expect(toDestination({ onboarded: true })).toBe('/today')
  })

  it('returns an onboarded user to where they were going, a first-run user to onboarding anyway', () => {
    expect(toDestination({ onboarded: true }, '/week')).toBe('/week')
    expect(toDestination({ onboarded: false }, '/week')).toBe('/onboarding')
  })
})

describe('toFormFailure', () => {
  it('puts a taken email on the email field', () => {
    expect(toFormFailure(apiError(409, 'users', 'emailTaken'))).toEqual({
      field: 'email',
      message: 'لهذا البريد حساب بالفعل.',
    })
  })

  it.each([
    [1, 'حاول بعد دقيقة'],
    [60, 'حاول بعد دقيقة'],
    [61, 'حاول بعد دقيقتين'],
    [300, 'حاول بعد 5 دقائق'],
    [840, 'حاول بعد 14 دقيقة'],
  ])('says how long to wait after %i seconds', (seconds, text) => {
    const failure = toFormFailure(
      apiError(429, 'auth', 'tooManyAttempts', { retryAfterSeconds: seconds }),
    )
    expect(failure.field).toBeNull()
    expect(failure.message).toContain(text)
  })

  it('falls back to one minute when the wait is missing', () => {
    expect(
      toFormFailure(apiError(429, 'auth', 'tooManyAttempts')).message,
    ).toContain('بعد دقيقة')
  })

  it('uses the catalogue message of any other API error, one for all wrong credentials', () => {
    expect(toFormFailure(apiError(401, 'auth', 'invalidCredentials'))).toEqual({
      field: null,
      message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    })
    expect(toFormFailure(apiError(409, 'auth', 'useGoogle')).message).toContain(
      'Google',
    )
  })

  it('uses the generic message for anything else', () => {
    expect(toFormFailure(new Error('network')).message).toBe(
      'تعذّر إكمال العملية. حاول مرة أخرى.',
    )
  })
})

describe('isTokenInvalid', () => {
  it('is true only for the auth tokenInvalid error', () => {
    expect(isTokenInvalid(apiError(401, 'auth', 'tokenInvalid'))).toBe(true)
    expect(isTokenInvalid(apiError(401, 'auth', 'invalidCredentials'))).toBe(
      false,
    )
    expect(isTokenInvalid(new Error('x'))).toBe(false)
  })
})
