import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CalcMethod, Weekday } from '@tis3a/contracts'
import type { Place } from '../types'
import { onboardingKeys, staleAfterSettings } from './keys'
import { toLocationInput } from './mappers'
import { onboardingService } from './service'

interface SaveLocationInput {
  place: Place
  method: CalcMethod
  /** Finishing onboarding then starts the first week today; it ends the day before this one. */
  weekStartDow: Weekday
}

export const useSaveLocation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ place, method, weekStartDow }: SaveLocationInput) =>
      onboardingService.saveSettings({
        location: toLocationInput(place),
        calcMethod: method,
        weekStartDow,
      }),
    // Not awaited: the next step must not wait for other pages' data to reload.
    onSuccess: () => {
      for (const queryKey of staleAfterSettings) {
        void queryClient.invalidateQueries({ queryKey })
      }
    },
  })
}

/** Marks onboarding done; the user it returns replaces the cached one, so the app guard lets them into Today. */
export const useCompleteOnboarding = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => onboardingService.complete(),
    onSuccess: (me) => queryClient.setQueryData(onboardingKeys.me, me),
  })
}
