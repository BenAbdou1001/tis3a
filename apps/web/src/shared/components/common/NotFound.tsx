import { Link } from '@tanstack/react-router'
import { t } from '@/shared/i18n/t'
import { Button } from '@/shared/components/ui/button'
import { EmptyState } from './EmptyState'

/** A link that leads nowhere: what happened, and the way back. */
export function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4">
      <EmptyState
        title={t('common.notFound.title')}
        description={t('common.notFound.description')}
        action={
          <Button asChild className="min-h-11">
            <Link to="/">{t('common.notFound.action')}</Link>
          </Button>
        }
      />
    </main>
  )
}
