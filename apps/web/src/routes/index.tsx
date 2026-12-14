import { createFileRoute } from '@tanstack/react-router'
import { redirectSignedIn } from '@/features/auth'
import { LandingPage, landingHead } from '@/features/landing'

export const Route = createFileRoute('/')({
  beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
  head: landingHead,
  component: LandingPage,
})
