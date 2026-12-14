import { z } from 'zod'

export const PASSWORD_MIN = 10
export const PASSWORD_MAX = 128
export const NAME_MAX = 80

// Messages are catalogue keys; `fieldError` translates them.
const email = z
  .string()
  .trim()
  .min(1, 'auth.validation.emailRequired')
  .pipe(z.email('auth.validation.emailInvalid'))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'auth.validation.passwordRequired'),
})

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'auth.validation.nameRequired')
    .max(NAME_MAX, 'auth.validation.nameTooLong'),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN, 'auth.validation.passwordTooShort')
    .max(PASSWORD_MAX, 'auth.validation.passwordTooLong'),
})
