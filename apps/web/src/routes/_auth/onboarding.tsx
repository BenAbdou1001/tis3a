import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { OnboardingPage } from '@/features/onboarding'
import { requireSession, useLocaleSync } from '@/features/auth'

// The intro plays first; "Skip" or its last scene opens the place. A bad `step` falls back to the intro.
const onboardingSearch = z.object({
  step: z.enum(['intro', 'place']).default('intro').catch('intro'),
})

export const Route = createFileRoute('/_auth/onboarding')({
  validateSearch: onboardingSearch,
  // An onboarded user never gets here: the `_auth` layout sends them to Today.
  beforeLoad: ({ context, location }) =>
    requireSession(context.queryClient, location.href),
  component: OnboardingRoute,
})

function OnboardingRoute() {
  const { step } = Route.useSearch()
  useLocaleSync()
  return <OnboardingPage step={step} />
}
