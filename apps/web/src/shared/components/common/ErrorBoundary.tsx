import type { ErrorComponentProps } from '@tanstack/react-router'
import { useEffect } from 'react'
import { captureError } from '@/integrations/observability'
import { t } from '@/shared/i18n/t'
import { Button } from '@/shared/components/ui/button'
import { EmptyState } from './EmptyState'

/** Route-level error screen (TanStack Router `errorComponent`). */
export function ErrorBoundary({ error, reset }: ErrorComponentProps) {
  useEffect(() => {
    captureError(error)
  }, [error])
  return (
    <EmptyState
      title={t('common.unexpected.title')}
      description={t('common.unexpected.description')}
      action={<Button onClick={reset}>{t('common.retry')}</Button>}
    />
  )
}
