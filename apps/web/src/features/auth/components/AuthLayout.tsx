import { Link, Outlet } from '@tanstack/react-router'
import { BrandLockup } from '@/shared/components/common/BrandMark'
import { LanguageToggle } from '@/shared/components/common/LanguageToggle'
import { t } from '@/shared/i18n/t'

/** The `_auth` layout: the lockup over a centred card on the paper background. */
export function AuthLayout() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8 bg-background px-4 py-10">
      <Link
        to="/"
        aria-label={t('auth.layout.home')}
        className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <BrandLockup />
      </Link>
      <main className="w-full max-w-md rounded-2xl border bg-card p-5 text-card-foreground sm:p-6">
        <Outlet />
      </main>
      <LanguageToggle />
    </div>
  )
}
