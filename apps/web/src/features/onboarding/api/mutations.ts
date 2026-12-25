import { useMutation, useQueryClient } from '@tanstack/react-query'
import { DEFAULT_WEEK_START } from '../lib/arrival'
import { methodOf } from '../lib/method'
import type { Place } from '../types'
import { onboardingKeys, staleAfterSettings } from './keys'
import { toLocationInput } from './mappers'
import { onboardingService } from './service'

/** The place, with the method of its country and the week start a new user begins with; both change later, in Settings and in the plan. */
export const useSaveLocation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (place: Place) =>
      onboardingService.saveSettings({
        location: toLocationInput(place),
        calcMethod: methodOf(place.countryCode),
        weekStartDow: DEFAULT_WEEK_START,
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
