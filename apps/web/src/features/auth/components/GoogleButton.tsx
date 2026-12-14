import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { env } from '@/shared/lib/env'

// A real link: the API starts the redirect, so it works with JavaScript off too.
export function GoogleButton() {
  return (
    <Button asChild variant="outline" className="h-11 w-full text-base">
      <a href={`${env.VITE_API_URL}/v1/auth/google`}>
        {/* Google's mark keeps its own colours (Google sign-in branding), so it is a static file, not tokens. */}
        <img src="/google-g.svg" alt="" aria-hidden className="size-5" />
        {t('auth.google')}
      </a>
    </Button>
  )
}
