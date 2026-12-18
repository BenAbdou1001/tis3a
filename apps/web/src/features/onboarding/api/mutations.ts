import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CalcMethod } from '@tis3a/contracts'
import type { Place } from '../types'
import { onboardingKeys, staleAfterSettings } from './keys'
import { toLocationInput } from './mappers'
import { onboardingService } from './service'

interface SaveLocationInput {
  place: Place
  method: CalcMethod
}

export const useSaveLocation = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ place, method }: SaveLocationInput) =>
      onboardingService.saveSettings({
        location: toLocationInput(place),
        calcMethod: method,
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
