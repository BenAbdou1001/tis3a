import { createFileRoute } from '@tanstack/react-router'
import { redirectSignedIn } from '@/features/auth'
import { LandingPage, landingHead } from '@/features/landing'
import { ssrWhenSessionKnown } from '@/shared/lib/session-on-server'

export const Route = createFileRoute('/')({
  ssr: () => ssrWhenSessionKnown(),
  beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
  head: landingHead,
  component: LandingPage,
})
