import type { Verdict } from '@tis3a/contracts'
import { create } from 'zustand'
import type { PlanFormValues } from '@/shared/types'
import type { WrapUpStep } from '../types'

/** What the user chose so far in one week's wrap-up. Kept in memory, so leaving the page and coming back keeps it. */
export interface WrapUpChoices {
  /** `null` until the film of the week has played: it plays once. */
  step: WrapUpStep | null
  verdict: Verdict | null
  /** Open tasks unticked by the user; every other open task stays in the week. */
  dropped: string[]
  /** The last send failed on these tasks. */
  carryFailed: boolean
  /** Next week's plan form as last edited; `null` until it first renders. */
  draft: PlanFormValues | null
}

const START: WrapUpChoices = {
  step: null,
  verdict: null,
  dropped: [],
  carryFailed: false,
  draft: null,
}

interface WrapUpState {
  key: string | null
  choices: WrapUpChoices
  update: (key: string, patch: Partial<WrapUpChoices>) => void
  reset: () => void
}

export const useWrapUpStore = create<WrapUpState>((set) => ({
  key: null,
  choices: START,
  // Choices of another user or week are dropped: the flow starts over.
  update: (key, patch) =>
    set((state) => {
      const base = state.key === key ? state.choices : START
      // Nothing changed (the plan form hands back the draft it was given): keep the state, so no re-render follows.
      const same =
        state.key === key &&
        (Object.keys(patch) as (keyof WrapUpChoices)[]).every(
          (name) => patch[name] === base[name],
        )
      return same ? state : { key, choices: { ...base, ...patch } }
    }),
  reset: () => set({ key: null, choices: START }),
}))

/** The choices for `key` (user and week), or the start of the flow while the store holds another's. */
export const useWrapUpChoices = (key: string): WrapUpChoices =>
  useWrapUpStore((state) => (state.key === key ? state.choices : START))
