import type { Step } from '../types'
import { IntroStory } from './IntroStory'
import { LocationStep } from './LocationStep'

/** The first run: a short intro that plays by itself, then the place (one tap when the browser can find it), then Today. */
export function OnboardingPage({ step }: { step: Step }) {
  return step === 'intro' ? <IntroStory /> : <LocationStep />
}
