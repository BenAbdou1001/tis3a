import { createFileRoute } from '@tanstack/react-router'
import { AuthLayout, redirectSignedIn } from '@/features/auth'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
  component: AuthLayout,
  errorComponent: ErrorBoundary,
})
