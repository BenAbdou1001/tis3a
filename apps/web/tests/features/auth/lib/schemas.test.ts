import { describe, expect, it } from 'vitest'
import { fieldError } from '@/features/auth/lib/field-error'
import {
  forgotSchema,
  loginSchema,
  registerSchema,
  resetSchema,
} from '@/features/auth/lib/schemas'

const messages = (result: { error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message)

describe('registerSchema', () => {
  const valid = {
    displayName: 'سلمى',
    email: 'salma@example.com',
    password: '0123456789',
  }

  it('accepts a valid form', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true)
  })

  it('wants 10 to 128 characters of password', () => {
    expect(
      messages(registerSchema.safeParse({ ...valid, password: '012345678' })),
    ).toEqual(['auth.validation.passwordTooShort'])
    expect(
      registerSchema.safeParse({ ...valid, password: 'a'.repeat(128) }).success,
    ).toBe(true)
    expect(
      messages(
        registerSchema.safeParse({ ...valid, password: 'a'.repeat(129) }),
      ),
    ).toEqual(['auth.validation.passwordTooLong'])
  })

  it('wants a name of 1 to 80 characters, spaces not counted', () => {
    expect(
      messages(registerSchema.safeParse({ ...valid, displayName: '   ' })),
    ).toEqual(['auth.validation.nameRequired'])
    expect(
      messages(
        registerSchema.safeParse({ ...valid, displayName: 'ا'.repeat(81) }),
      ),
    ).toEqual(['auth.validation.nameTooLong'])
  })
})

describe('loginSchema', () => {
  it('asks for the email first, then its shape', () => {
    expect(
      messages(loginSchema.safeParse({ email: ' ', password: 'x' })),
    ).toEqual(['auth.validation.emailRequired'])
    expect(
      messages(loginSchema.safeParse({ email: 'nope', password: 'x' })),
    ).toEqual(['auth.validation.emailInvalid'])
  })

  it('does not judge the length of an existing password', () => {
    expect(
      loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success,
    ).toBe(true)
  })
})

describe('fieldError', () => {
  const field = (
    isBlurred: boolean,
    submissionAttempts: number,
    errors: unknown[],
  ) => ({
    state: { meta: { errors, isBlurred } },
    form: { state: { submissionAttempts } },
  })
  const errors = [{ message: 'auth.validation.emailRequired' }]

  it('translates the first message once the field was left', () => {
    expect(fieldError(field(true, 0, errors))).toBe('أدخل بريدك الإلكتروني.')
  })

  it('translates it after a submit even if the field was never left', () => {
    expect(fieldError(field(false, 1, errors))).toBe('أدخل بريدك الإلكتروني.')
  })

  it('stays quiet while typing before the first submit, and without errors', () => {
    expect(fieldError(field(false, 0, errors))).toBeUndefined()
    expect(fieldError(field(true, 1, []))).toBeUndefined()
  })
})

describe('resetSchema', () => {
  it('accepts matching passwords and flags a mismatch on the confirm field', () => {
    expect(
      resetSchema.safeParse({ password: '0123456789', confirm: '0123456789' })
        .success,
    ).toBe(true)
    const result = resetSchema.safeParse({
      password: '0123456789',
      confirm: '0123456780',
    })
    expect(messages(result)).toEqual(['auth.validation.passwordMismatch'])
    expect(result.error?.issues[0]?.path).toEqual(['confirm'])
  })
})

describe('forgotSchema', () => {
  it('needs a valid email', () => {
    expect(forgotSchema.safeParse({ email: 'a@b.co' }).success).toBe(true)
    expect(messages(forgotSchema.safeParse({ email: '' }))).toContain(
      'auth.validation.emailRequired',
    )
  })
})
