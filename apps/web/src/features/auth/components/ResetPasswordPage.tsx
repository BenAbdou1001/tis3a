import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { Link, useNavigate } from '@tanstack/react-router'
import { isTokenInvalid, toDestination, toFormFailure } from '../api/mappers'
import { useResetPassword } from '../api/mutations'
import { fieldError } from '@/shared/lib/field-error'
import { resetSchema } from '../lib/schemas'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { FormAlert } from './FormAlert'
import { PasswordField } from './PasswordField'

interface ResetPasswordPageProps {
  /** `?token=` of the emailed link; absent when the link was cut. */
  token?: string
}

export function ResetPasswordPage({ token }: ResetPasswordPageProps) {
  const reset = useResetPassword(token ?? '')
  const navigate = useNavigate()
  const [failure, setFailure] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const form = useForm({
    defaultValues: { password: '', confirm: '' },
    validators: { onChange: resetSchema },
    onSubmit: async ({ value }) => {
      setFailure(null)
      let user
      try {
        ;({ user } = await reset.mutateAsync({ password: value.password }))
      } catch (error) {
        if (isTokenInvalid(error)) {
          setInvalid(true)
        } else {
          setFailure(toFormFailure(error).message)
        }
        return
      }
      await navigate({ href: toDestination(user), viewTransition: true })
    },
  })

  if (!token || invalid) {
    return (
      <div className="flex flex-col gap-5">
        <header>
          <h1 className="text-[1.75rem] leading-9 font-medium">
            {t('auth.reset.invalidTitle')}
          </h1>
        </header>
        <FormAlert message={t('errors.auth.tokenInvalid')} />
        <Link
          to="/forgot-password"
          className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('auth.reset.requestNew')}
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-[1.75rem] leading-9 font-medium">
          {t('auth.reset.title')}
        </h1>
        <p className="text-muted-foreground">{t('auth.reset.subtitle')}</p>
      </header>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        {failure ? <FormAlert message={failure} /> : null}
        <form.Field name="password">
          {(field) => (
            <PasswordField
              label={t('auth.fields.newPassword')}
              autoComplete="new-password"
              meter
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
              error={fieldError(field)}
            />
          )}
        </form.Field>
        <form.Field name="confirm">
          {(field) => (
            <PasswordField
              label={t('auth.fields.confirmPassword')}
              autoComplete="new-password"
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
              {isSubmitting ? t('common.pending') : t('auth.reset.submit')}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  )
}
