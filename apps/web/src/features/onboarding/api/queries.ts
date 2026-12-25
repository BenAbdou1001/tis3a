import { skipToken, useQuery } from '@tanstack/react-query'
import { methodOf } from '../lib/method'
import type { Place } from '../types'
import { onboardingKeys } from './keys'
import { toPlace, toSkyPrayers } from './mappers'
import { onboardingService } from './service'

const PLACE_STALE_MS = 10 * 60 * 1000

export const MIN_SEARCH_LENGTH = 2

/** Cities matching `term`; nothing is asked below two characters. */
export const useCitySearch = (term: string) =>
  useQuery({
    queryKey: onboardingKeys.search(term),
    queryFn:
      term.length >= MIN_SEARCH_LENGTH
        ? () => onboardingService.search(term)
        : skipToken,
    select: (dtos) => dtos.map(toPlace),
    staleTime: PLACE_STALE_MS,
  })

/** Today's five times at `place`; nothing is asked until there is one. */
export const usePrayerPreview = (place: Place | null) =>
  useQuery({
    queryKey: onboardingKeys.preview(place?.lat ?? 0, place?.lng ?? 0),
    queryFn: place
      ? () => onboardingService.preview(place, methodOf(place.countryCode))
      : skipToken,
    select: toSkyPrayers,
    staleTime: PLACE_STALE_MS,
  })
