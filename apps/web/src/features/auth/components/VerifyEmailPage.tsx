import { useEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { useVerifyEmail } from '../api/mutations'
import { t } from '@/shared/i18n/t'
import { FormAlert } from './FormAlert'

const linkClass =
  'inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline'

interface VerifyEmailPageProps {
  /** `?token=` of the emailed link; absent when the link was cut. */
  token?: string
}

export function VerifyEmailPage({ token }: VerifyEmailPageProps) {
  const verify = useVerifyEmail()
  // The token is single-use: one call even when React runs the effect twice in development.
  const sent = useRef(false)
  useEffect(() => {
    if (token && !sent.current) {
      sent.current = true
      verify.mutate(token)
    }
  }, [token, verify])

  const failed = !token || verify.isError
  return (
    // A live region, so a screen reader hears pending turn into success.
    <output className="flex flex-col gap-5" aria-live="polite">
      {verify.isSuccess ? (
        <>
          <h1 className="text-[1.75rem] leading-9 font-medium">
            {t('auth.verify.successTitle')}
          </h1>
          <p className="text-muted-foreground">
            {t('auth.verify.successBody')}
          </p>
          <Link to="/today" className={linkClass}>
            {t('auth.verify.toToday')}
          </Link>
        </>
      ) : failed ? (
        <>
          <h1 className="text-[1.75rem] leading-9 font-medium">
            {t('auth.verify.failedTitle')}
          </h1>
          <FormAlert message={t('errors.auth.tokenInvalid')} />
          <Link to="/login" className={linkClass}>
            {t('auth.verify.toLogin')}
          </Link>
        </>
      ) : (
        <h1 className="text-[1.75rem] leading-9 font-medium">
          {t('auth.verify.pendingTitle')}
        </h1>
      )}
    </output>
  )
}
