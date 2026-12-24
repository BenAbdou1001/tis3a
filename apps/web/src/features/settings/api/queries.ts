import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query'
import { loadPage } from '@/shared/lib/load-page'
import { localDateIn } from '@/shared/lib/date'
import { settingsKeys } from './keys'
import { toPlace, toSettingsView } from './mappers'
import { settingsService } from './service'

const ME_STALE_MS = 5 * 60 * 1000
const PLACE_STALE_MS = 10 * 60 * 1000

export const MIN_SEARCH_LENGTH = 2

// Same key and answer as the auth feature's `me`, so the page reads what the shell already loaded.
export const settingsMeOptions = () =>
  queryOptions({
    queryKey: settingsKeys.me,
    queryFn: () => settingsService.me(),
    select: toSettingsView,
    staleTime: ME_STALE_MS,
  })

export const useSettingsMe = () => useQuery(settingsMeOptions())

/** Today's day (times and blocks) at `date`; nothing is asked until the user's date is known. */
export const dayQueryOptions = (date: string | null) =>
  queryOptions({
    queryKey: settingsKeys.day(date ?? ''),
    queryFn: date ? () => settingsService.day(date) : skipToken,
  })

const blocksOptions = () =>
  queryOptions({
    queryKey: settingsKeys.blocks(),
    queryFn: () => settingsService.blocks(),
  })

export const useBlockSettings = () => useQuery(blocksOptions())

/** The route loader's prefetch: the account, today's times and the types of the blocks. */
export async function prefetchSettings(queryClient: QueryClient) {
  const { settings } = await queryClient.ensureQueryData(settingsMeOptions())
  await loadPage(
    queryClient.ensureQueryData(blocksOptions()),
    settings.timezone
      ? queryClient.ensureQueryData(
          dayQueryOptions(localDateIn(settings.timezone)),
        )
      : Promise.resolve(),
  )
}

export const useTodayDay = (date: string | null) =>
  useQuery(dayQueryOptions(date))

/** Cities matching `term`; nothing is asked below two characters. */
export const useCitySearch = (term: string) =>
  useQuery({
    queryKey: settingsKeys.search(term),
    queryFn:
      term.length >= MIN_SEARCH_LENGTH
        ? () => settingsService.search(term)
        : skipToken,
    select: (dtos) => dtos.map(toPlace),
    staleTime: PLACE_STALE_MS,
  })
