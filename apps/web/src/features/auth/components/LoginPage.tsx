import { Link } from '@tanstack/react-router'
import { t } from '@/shared/i18n/t'
import { AuthDivider } from './AuthDivider'
import { FormAlert } from './FormAlert'
import { GoogleButton } from './GoogleButton'
import { LoginForm } from './LoginForm'

interface LoginPageProps {
  /** `?error=google`: the Google round trip failed. */
  googleFailed?: boolean
  /** `?expired=1`: the session ran out and a refresh did not help. */
  expired?: boolean
  /** `?next=`: a local path to return to after signing in. */
  next?: string
}

export function LoginPage({ googleFailed, expired, next }: LoginPageProps) {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-[1.75rem] leading-9 font-medium">
          {t('auth.login.title')}
        </h1>
        <p className="text-muted-foreground">{t('auth.login.subtitle')}</p>
      </header>
      {googleFailed ? (
        <FormAlert message={t('auth.login.googleFailed')} />
      ) : null}
      {expired ? (
        <FormAlert tone="info" message={t('auth.login.expired')} />
      ) : null}
      <GoogleButton />
      <AuthDivider />
      <LoginForm next={next} />
      <div className="flex flex-wrap items-center justify-between gap-x-4 text-sm">
        <Link
          to="/forgot-password"
          className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('auth.login.forgot')}
        </Link>
        <p className="text-muted-foreground">
          {t('auth.login.noAccount')}{' '}
          <Link
            to="/register"
            className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
          >
            {t('auth.login.toRegister')}
          </Link>
        </p>
      </div>
    </div>
  )
}
