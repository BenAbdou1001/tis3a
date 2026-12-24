import { createFileRoute } from '@tanstack/react-router'
import { AuthLayout, redirectSignedIn } from '@/features/auth'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'
import { ssrWhenSessionKnown } from '@/shared/lib/session-on-server'

export const Route = createFileRoute('/_auth')({
  ssr: () => ssrWhenSessionKnown(),
  beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
  component: AuthLayout,
  errorComponent: ErrorBoundary,
})
