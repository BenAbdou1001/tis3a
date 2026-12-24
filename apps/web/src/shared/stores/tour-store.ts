import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { tabStorage } from '@/shared/lib/session-flags'

interface TourState {
  /** The step on show of the tour of the app; `null`: no tour. Onboarding starts it, the shell plays it. */
  step: number | null
  setStep: (step: number | null) => void
}

// Kept for the browser tab, so a reload in the middle goes on from the same step.
export const useTourStore = create<TourState>()(
  persist((set) => ({ step: null, setStep: (step) => set({ step }) }), {
    name: 'tis3a.tour',
    storage: tabStorage,
  }),
)
