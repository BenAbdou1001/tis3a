import { useMe } from '../api/queries'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/shared/components/ui/alert'
import { t } from '@/shared/i18n/t'

/** Settings banner until the account's email is verified. Nothing while loading, signed out or verified. */
export function VerifyEmailBanner() {
  const { data: me } = useMe()
  if (!me || me.emailVerified) {
    return null
  }
  const [before, after = ''] = t('auth.verify.bannerBody').split('{email}')
  return (
    <Alert>
      <AlertTitle>{t('auth.verify.banner')}</AlertTitle>
      <AlertDescription>
        {/* One element: the description is a grid, which would give each piece of the sentence its own line. */}
        <p>
          {before}
          {/* The address reads left to right inside the Arabic sentence. */}
          <bdi dir="ltr">{me.email}</bdi>
          {after}
        </p>
      </AlertDescription>
    </Alert>
  )
}
