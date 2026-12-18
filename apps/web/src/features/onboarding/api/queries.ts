import { skipToken, useQuery } from '@tanstack/react-query'
import type { CalcMethod } from '@tis3a/contracts'
import { currentWeekStart } from '@/shared/lib/week'
import type { Coordinates, Place } from '../types'
import { onboardingKeys } from './keys'
import { toPlace, toPrayerPreview } from './mappers'
import { onboardingService } from './service'

const PLACE_STALE_MS = 10 * 60 * 1000
const ME_STALE_MS = 5 * 60 * 1000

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

/** The city at the browser's coordinates; nothing is asked until there are some. */
export const useReversePlace = (coords: Coordinates | null) =>
  useQuery({
    queryKey: onboardingKeys.reverse(coords?.lat ?? 0, coords?.lng ?? 0),
    queryFn: coords ? () => onboardingService.reverse(coords) : skipToken,
    select: toPlace,
    staleTime: PLACE_STALE_MS,
  })

/** Today's five times at `place` by `method`; nothing is asked until there is a place. */
export const usePrayerPreview = (place: Place | null, method: CalcMethod) =>
  useQuery({
    queryKey: onboardingKeys.preview(
      place?.lat ?? 0,
      place?.lng ?? 0,
      place?.timezone ?? '',
      method,
    ),
    queryFn: place
      ? () => onboardingService.preview(place, place.timezone, method)
      : skipToken,
    select: toPrayerPreview,
    staleTime: PLACE_STALE_MS,
  })

/** The week the first plan is for: this week at the saved place. `null` while no place is saved (step 2 not done). */
export const useCurrentWeekStart = () =>
  useQuery({
    queryKey: onboardingKeys.me,
    queryFn: () => onboardingService.me(),
    select: ({ settings }) =>
      settings.timezone
        ? currentWeekStart(settings.timezone, settings.weekStartDow)
        : null,
    staleTime: ME_STALE_MS,
  })

/** Whether `weekStart` already has a plan, so a reload after saving it offers only to finish; nothing is asked without a week. */
export const useHasPlan = (weekStart: string | null | undefined) =>
  useQuery({
    queryKey: onboardingKeys.plan(weekStart ?? ''),
    queryFn: weekStart ? () => onboardingService.plan(weekStart) : skipToken,
    select: (plan) => plan !== null,
  })
