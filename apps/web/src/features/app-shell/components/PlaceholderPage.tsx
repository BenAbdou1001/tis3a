import { PageHeader } from '@/shared/components/common/PageHeader'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { copy } from '../copy'
import type { ShellPage } from '../types'

// Stands in for each page until its own issue lands (W2.5 Today, W3.1 Week, W5.3 Insights, W1.5 Settings, W3.4 Wrap-up).
export function PlaceholderPage({ page }: { page: ShellPage }) {
  return (
    <>
      <PageHeader title={copy.pages[page]} />
      <EmptyState
        title={copy.empty.title}
        description={copy.empty.description}
      />
    </>
  )
}
