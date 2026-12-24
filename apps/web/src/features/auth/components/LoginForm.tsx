import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import { toDestination, toFormFailure } from '../api/mappers'
import { useLogin } from '../api/mutations'
import { fieldError } from '@/shared/lib/field-error'
import { loginSchema } from '../lib/schemas'
import { Button } from '@/shared/components/ui/button'
import { TextField } from '@/shared/components/common/TextField'
import { t } from '@/shared/i18n/t'
import { FormAlert } from './FormAlert'
import { PasswordField } from './PasswordField'

interface LoginFormProps {
  /** Where an onboarded user goes after signing in (the page the guard turned away). */
  next?: string
}

export function LoginForm({ next }: LoginFormProps) {
  const login = useLogin()
  const navigate = useNavigate()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onChange: loginSchema },
    onSubmit: async ({ value }) => {
      setFailure(null)
      let user
      try {
        ;({ user } = await login.mutateAsync({
          email: value.email.trim(),
          password: value.password,
        }))
      } catch (error) {
        setFailure(toFormFailure(error).message)
        return
      }
      await navigate({
        href: toDestination(user, next),
        viewTransition: true,
      })
    },
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      {failure ? <FormAlert message={failure} /> : null}
      <form.Field name="email">
        {(field) => (
          <TextField
            label={t('auth.fields.email')}
            type="email"
            dir="ltr"
            autoComplete="email"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(event) => field.handleChange(event.target.value)}
            error={fieldError(field)}
          />
        )}
      </form.Field>
      <form.Field name="password">
        {(field) => (
          <PasswordField
            autoComplete="current-password"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={(event) => field.handleChange(event.target.value)}
            error={fieldError(field)}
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
            {isSubmitting ? t('common.pending') : t('auth.login.submit')}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
