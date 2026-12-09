import { PageHeader } from '@/shared/components/common/PageHeader'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { t } from '@/shared/i18n/t'
import type { ShellPage } from '../types'

// Stands in for each page until its own issue lands (W2.5 Today, W3.1 Week, W5.3 Insights, W1.5 Settings, W3.4 Wrap-up).
export function PlaceholderPage({ page }: { page: ShellPage }) {
  return (
    <>
      <PageHeader title={t(`shell.pages.${page}`)} />
      <EmptyState
        title={t('shell.empty.title')}
        description={t('shell.empty.description')}
      />
    </>
  )
}
