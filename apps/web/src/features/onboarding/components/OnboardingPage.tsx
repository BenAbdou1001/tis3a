import type { Step } from '../types'
import { LocationStep } from './LocationStep'
import { PlanStep } from './PlanStep'
import type { PlanFormSlot } from './PlanStep'
import { StepIndicator } from './StepIndicator'

/** The first-run flow. Step 1 (signing in) is done; step 2 picks the city; step 3 plans the first week. */
export function OnboardingPage({
  step,
  planForm,
}: {
  step: Step
  planForm: PlanFormSlot
}) {
  return (
    <div className="flex flex-col gap-6">
      <StepIndicator current={step} />
      {step === 2 ? <LocationStep /> : <PlanStep planForm={planForm} />}
    </div>
  )
}
