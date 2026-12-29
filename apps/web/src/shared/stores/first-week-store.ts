import { useEffect } from 'react'
import { useHydrated } from '@tanstack/react-router'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  parseFirstWeekHint,
  requestCookies,
  writeFirstWeekHint,
} from '@/shared/lib/first-week-cookie'
import { clearGuideLater, deviceStorage } from '@/shared/lib/session-flags'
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
   * only goes back to the logo. After the first morning: begin the day (`small`: nothing was done the day before), change
   * a part of it, then `tonight`; `back`: the user was away for days. `walk`: a new day, the dot walks down to now.
   */
  today:
    | 'session'
    | 'rest'
    | 'reviewed'
    | 'home'
    | 'morning'
    | 'small'
    | 'back'
    | 'change'
    | 'tonight'
    | 'walk'
    | null
  /** The first planned day, `YYYY-MM-DD`: the guide leads the first close from that day on. `null` once a day is closed. */
  evening: string | null
  /** The day the first morning may play from, `YYYY-MM-DD`: the one after joining. `null` once it did. */
  morning: string | null
  /** The last day Today was opened after Fajr on this device, `YYYY-MM-DD`. */
  seen: string | null
  /** The first planned day, `YYYY-MM-DD`: the guide leads the first review of a week. `null` once one is done. */
  review: string | null
  /**
   * The guide of the first visit to Week waits: all of it, or only its rebalance (`balance`), when the rest was seen
   * before the week began. `null` once it is over.
   */
  weekGuide: 'all' | 'balance' | null
  /** The week, by its first day, whose offer to rebalance was answered: at most one a week. */
  offered: string | null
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
  morning: null,
  seen: null,
  review: null,
  weekGuide: null,
  offered: null,
}

/** Before anyone's first day: a guide led from it never calls the day or the week the first one. */
const LONG_AGO = '2000-01-01'

interface FirstWeekState {
  /** The user it belongs to: another one on this browser never reads it. */
  owner: string | null
  week: FirstWeek
  /** Where the sun of the first screen stood, then the guide's dot: the dot of the next page leaves from there. */
  sun: { x: number; y: number; size: number } | null
  /** Counts the replays, so that Today starts over. */
  replays: number
  update: (owner: string, patch: Partial<FirstWeek>) => void
  /** The guides play again, each at its own moment: Today now, then Week, the evening and the review of the week. */
  replay: (owner: string) => void
  setSun: (sun: FirstWeekState['sun']) => void
  reset: () => void
}

export const useFirstWeekStore = create<FirstWeekState>()(
  persist(
    (set, get) => ({
      owner: null,
      week: START,
      sun: null,
      replays: 0,
      update: (owner, patch) =>
        set((state) => ({
          owner,
          // Kept by an older version, a week may lack a newer field.
          week: {
            ...START,
            ...(state.owner === owner ? state.week : null),
            ...patch,
          },
        })),
      replay: (owner) => {
        clearGuideLater()
        get().update(owner, {
          today: 'morning',
          evening: LONG_AGO,
          review: LONG_AGO,
          weekGuide: 'all',
        })
        set(({ replays }) => ({ replays: replays + 1 }))
      },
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

/** `useFirstWeek` for what the server paints too: until hydrated, the step comes from the cookie. */
export function usePaintedFirstWeek(owner: string | undefined): FirstWeek {
  const stored = useFirstWeek(owner)
  const isHydrated = useHydrated()
  const { step, from } = stored
  useEffect(() => {
    if (owner && isHydrated) {
      writeFirstWeekHint(owner, { step, from })
    }
  }, [owner, isHydrated, step, from])
  return isHydrated
    ? stored
    : { ...stored, ...parseFirstWeekHint(requestCookies(), owner) }
}
