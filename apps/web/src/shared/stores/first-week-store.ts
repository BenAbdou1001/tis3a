import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { deviceStorage } from '@/shared/lib/session-flags'
import type { PlanFormValues } from '@/shared/types'

/** How far a new user is with the first week. Onboarding starts it, the planning page moves it, Today shows it. */
export interface FirstWeek {
  /** The step of the guide on the planning page; `null`: no first week under way. */
  step: number | null
  /** The first day to plan, `YYYY-MM-DD`, for a user who joined after Isha: that day is over. */
  from: string | null
  /** The plan form as last edited. */
  values: PlanFormValues | null
  /**
   * What the guide says on Today: start a session, rest until the week begins, or the first review is over. `home`: it
   * only goes back to the logo.
   */
  today: 'session' | 'rest' | 'reviewed' | 'home' | null
  /** The first planned day, `YYYY-MM-DD`: the guide leads the first close from that day on. `null` once a day is closed. */
  evening: string | null
  /** The first planned day, `YYYY-MM-DD`: the guide leads the first review of a week. `null` once one is done. */
  review: string | null
}

/** What the evening review needs to lead the first close; Today holds it. */
export interface EveningGuide {
  /** `FirstWeek.evening` of the signed-in user. */
  from: string | null
  /** The end of the page, where the guide's bar stands. */
  slot: HTMLElement | null
  update: (patch: Partial<FirstWeek>) => void
}

const START: FirstWeek = {
  step: null,
  from: null,
  values: null,
  today: null,
  evening: null,
  review: null,
}

interface FirstWeekState {
  /** The user it belongs to: another one on this browser never reads it. */
  owner: string | null
  week: FirstWeek
  /** Where the sun of the first screen stood, then the guide's dot: the dot of the next page leaves from there. */
  sun: { x: number; y: number; size: number } | null
  update: (owner: string, patch: Partial<FirstWeek>) => void
  setSun: (sun: FirstWeekState['sun']) => void
  reset: () => void
}

export const useFirstWeekStore = create<FirstWeekState>()(
  persist(
    (set) => ({
      owner: null,
      week: START,
      sun: null,
      update: (owner, patch) =>
        set((state) => ({
          owner,
          week: { ...(state.owner === owner ? state.week : START), ...patch },
        })),
      setSun: (sun) => set({ sun }),
      reset: () => set({ owner: null, week: START, sun: null }),
    }),
    {
      name: 'tis3a.first-week',
      storage: deviceStorage,
      partialize: ({ owner, week }) => ({ owner, week }),
    },
  ),
)

/** The first week of the signed-in user, or none. */
export const useFirstWeek = (owner: string | undefined): FirstWeek =>
  useFirstWeekStore((state) => (state.owner === owner ? state.week : START))
