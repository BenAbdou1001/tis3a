import { createFileRoute } from '@tanstack/react-router'
import { AppLayout, AppPending } from '@/features/app-shell'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'

export const Route = createFileRoute('/_app')({
  component: () => <AppLayout />,
  pendingComponent: AppPending,
  errorComponent: ErrorBoundary,
})
