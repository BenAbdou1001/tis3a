import { useEffect, useRef, useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { toFormFailure } from '../api/mappers'
import { useForgotPassword } from '../api/mutations'
import { fieldError } from '@/shared/lib/field-error'
import { forgotSchema } from '../lib/schemas'
import { Button } from '@/shared/components/ui/button'
import { TextField } from '@/shared/components/common/TextField'
import { t } from '@/shared/i18n/t'
import { FormAlert } from './FormAlert'

const linkClass =
  'inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline'

export function ForgotPasswordPage() {
  const forgot = useForgotPassword()
  const [failure, setFailure] = useState<string | null>(null)
  // The submit button unmounts with the form: keep keyboard focus on the page.
  const backLink = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (forgot.isSuccess) {
      backLink.current?.focus()
    }
  }, [forgot.isSuccess])
  const form = useForm({
    defaultValues: { email: '' },
    validators: { onChange: forgotSchema },
    onSubmit: async ({ value }) => {
      setFailure(null)
      try {
        await forgot.mutateAsync({ email: value.email.trim() })
      } catch (error) {
        setFailure(toFormFailure(error).message)
      }
    },
  })

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-[1.75rem] leading-9 font-medium">
          {t('auth.forgot.title')}
        </h1>
        <p className="text-muted-foreground">{t('auth.forgot.subtitle')}</p>
      </header>
      {forgot.isSuccess ? (
        // The same answer for every email, so nobody can probe which ones exist.
        <FormAlert tone="info" message={t('auth.forgot.sent')} />
      ) : (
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
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full text-base"
              >
                {isSubmitting ? t('common.pending') : t('auth.forgot.submit')}
              </Button>
            )}
          </form.Subscribe>
        </form>
      )}
      <Link ref={backLink} to="/login" className={linkClass}>
        {t('auth.forgot.back')}
      </Link>
    </div>
  )
}
