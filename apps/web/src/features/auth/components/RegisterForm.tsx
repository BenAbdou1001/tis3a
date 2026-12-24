import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { Link, useNavigate } from '@tanstack/react-router'
import { toDestination, toFormFailure } from '../api/mappers'
import { useRegister } from '../api/mutations'
import { fieldError } from '@/shared/lib/field-error'
import { PASSWORD_MIN, registerSchema } from '../lib/schemas'
import type { FormFailure } from '../types'
import { Button } from '@/shared/components/ui/button'
import { TextField } from '@/shared/components/common/TextField'
import { t } from '@/shared/i18n/t'
import { FormAlert } from './FormAlert'
import { PasswordField } from './PasswordField'

// Live while typing: how many characters are still missing, then a quiet "fine".
function passwordHint(length: number): string {
  if (length === 0) {
    return t('auth.register.passwordHint')
  }
  return length >= PASSWORD_MIN
    ? t('auth.register.passwordOk')
    : t('auth.register.passwordRemaining', { count: PASSWORD_MIN - length })
}

export function RegisterForm() {
  const register = useRegister()
  const navigate = useNavigate()
  const [failure, setFailure] = useState<FormFailure | null>(null)
  const form = useForm({
    defaultValues: { displayName: '', email: '', password: '' },
    validators: { onChange: registerSchema },
    onSubmit: async ({ value }) => {
      setFailure(null)
      let user
      try {
        ;({ user } = await register.mutateAsync({
          displayName: value.displayName.trim(),
          email: value.email.trim(),
          password: value.password,
        }))
      } catch (error) {
        setFailure(toFormFailure(error))
        return
      }
      await navigate({ href: toDestination(user), viewTransition: true })
    },
  })
  const emailTaken = failure?.field === 'email'

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      {failure && !emailTaken ? <FormAlert message={failure.message} /> : null}
      <form.Field name="displayName">
        {(field) => (
          <TextField
            label={t('auth.fields.name')}
            autoComplete="name"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(event) => field.handleChange(event.target.value)}
            error={fieldError(field)}
          />
        )}
      </form.Field>
      <form.Field name="email">
        {(field) => (
          <TextField
            label={t('auth.fields.email')}
            type="email"
            dir="ltr"
            autoComplete="email"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(event) => {
              setFailure(null)
              field.handleChange(event.target.value)
            }}
            error={
              emailTaken ? (
                <>
                  {failure.message}{' '}
                  <Link to="/login" className="font-medium underline">
                    {t('auth.register.emailTakenLogin')}
                  </Link>
                </>
              ) : (
                fieldError(field)
              )
            }
          />
        )}
      </form.Field>
      <form.Field name="password">
        {(field) => (
          <PasswordField
            autoComplete="new-password"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(event) => field.handleChange(event.target.value)}
            error={fieldError(field)}
            hint={
              <span aria-live="polite">
                {passwordHint(field.state.value.length)}
              </span>
            }
          />
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full text-base"
          >
            {isSubmitting ? t('common.pending') : t('auth.register.submit')}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
