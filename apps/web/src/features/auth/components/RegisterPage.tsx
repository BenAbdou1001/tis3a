import { Link } from '@tanstack/react-router'
import { t } from '@/shared/i18n/t'
import { AuthDivider } from './AuthDivider'
import { GoogleButton } from './GoogleButton'
import { RegisterForm } from './RegisterForm'

export function RegisterPage() {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-[1.75rem] leading-9 font-medium">
          {t('auth.register.title')}
        </h1>
        <p className="text-muted-foreground">{t('auth.register.subtitle')}</p>
      </header>
      <GoogleButton />
      <AuthDivider />
      <RegisterForm />
      <p className="text-sm text-muted-foreground">
        {t('auth.register.hasAccount')}{' '}
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('auth.register.toLogin')}
        </Link>
      </p>
    </div>
  )
}
