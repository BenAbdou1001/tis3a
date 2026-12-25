import { createFileRoute } from '@tanstack/react-router'
import { OnboardingPage } from '@/features/onboarding'
import { requireSession, useLocaleSync } from '@/features/auth'

export const Route = createFileRoute('/_auth/onboarding')({
  // An onboarded user never gets here: the `_auth` layout sends them to Today.
  beforeLoad: ({ context, location }) =>
    requireSession(context.queryClient, location.href),
  component: OnboardingRoute,
})

function OnboardingRoute() {
  useLocaleSync()
  return <OnboardingPage />
}
