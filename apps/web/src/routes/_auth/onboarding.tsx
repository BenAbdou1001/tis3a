import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { OnboardingPage } from '@/features/onboarding'
import { requireSession, useLocaleSync } from '@/features/auth'
import { PlanForm } from '@/features/plans'

// Step 1 (signing in) is done, so the flow starts at 2. A bad `step` falls back to it.
const onboardingSearch = z.object({
  step: z.literal([2, 3]).default(2).catch(2),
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
  return (
    <OnboardingPage
      step={step}
      planForm={({ weekStart, onSaved, back }) => (
        <PlanForm
          mode="first"
          weekStart={weekStart}
          onSaved={onSaved}
          back={back}
        />
      )}
    />
  )
}
