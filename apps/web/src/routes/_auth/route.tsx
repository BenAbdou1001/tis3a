import { createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '@/features/auth'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'

export const Route = createFileRoute('/_auth')({
  component: AuthLayout,
  errorComponent: ErrorBoundary,
})
