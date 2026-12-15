import { EmptyState } from '@/shared/components/common/EmptyState'
import { t } from '@/shared/i18n/t'
import type { Step } from '../types'
import { LocationStep } from './LocationStep'
import { StepIndicator } from './StepIndicator'

/** The first-run flow. Step 1 (signing in) is done; step 2 picks the city; step 3 is W2.4. */
export function OnboardingPage({ step }: { step: Step }) {
  return (
    <div className="flex flex-col gap-6">
      <StepIndicator current={step} />
      {step === 2 ? (
        <LocationStep />
      ) : (
        // W2.4 replaces this with the first-week plan.
        <EmptyState
          title={t('onboarding.plan.title')}
          description={t('onboarding.plan.description')}
        />
      )}
    </div>
  )
}
