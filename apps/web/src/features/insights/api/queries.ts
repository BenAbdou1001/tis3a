import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { loadPage } from '@/shared/lib/load-page'
import { isTooLong, rangeOf } from '../lib/range'
import type { InsightsRange, InsightsSearch } from '../types'
import { insightsKeys } from './keys'
import { toInsights } from './mappers'
import { insightsService } from './service'

const ME_STALE_MS = 5 * 60_000

const meOptions = () =>
  queryOptions({
    queryKey: insightsKeys.me,
    queryFn: () => insightsService.me(),
    staleTime: ME_STALE_MS,
  })

const todayOptions = () =>
  queryOptions({
    queryKey: insightsKeys.today,
    queryFn: () => insightsService.today(),
  })

const insightsOptions = (range: InsightsRange) =>
  queryOptions({
    queryKey: insightsKeys.get(range.from, range.to),
    queryFn: () => insightsService.get(range),
  })

const habitsOptions = () =>
  queryOptions({
    queryKey: insightsKeys.habits,
    queryFn: () => insightsService.habits(),
  })

/** The route loader's prefetch: the period's dates (from the server's today), its figures and the name lists. */
export async function prefetchInsights(
  queryClient: QueryClient,
  search: InsightsSearch,
): Promise<void> {
  // Never throws: a failed `me` or `today` (no saved location: 422) shows the page's own error with a retry.
  await loadPage(
    queryClient.ensureQueryData(meOptions()),
    queryClient.ensureQueryData(todayOptions()),
  )
  const today = queryClient.getQueryData(todayOptions().queryKey)
  if (!today) {
    return
  }
  const range = rangeOf(search, today.date)
  await loadPage(
    isTooLong(range)
      ? Promise.resolve()
      : queryClient.ensureQueryData(insightsOptions(range)),
    queryClient.ensureQueryData(habitsOptions()),
  )
}

/**
 * The period's dates and figures. A range over the limit is never sent (`tooLong`); otherwise `data` once every input
 * has loaded, else the first error (with a retry) or pending.
 */
export function useInsights(search: InsightsSearch) {
  const me = useQuery(meOptions())
  const today = useQuery(todayOptions())
  const range = today.data ? rangeOf(search, today.data.date) : null
  const tooLong = range !== null && isTooLong(range)
  return useQueries({
    queries: [
      {
        ...insightsOptions(range ?? { from: '', to: '' }),
        enabled: range !== null && !tooLong,
      },
      habitsOptions(),
    ],
    combine: ([insights, habits]) => {
      // `me` only orders the calendar's weeks: without it the page still works.
      const all = tooLong ? [today] : [today, insights, habits]
      return {
        range,
        today: today.data?.date,
        weekStartDow:
          me.data?.settings.weekStartNext?.dow ??
          me.data?.settings.weekStartDow ??
          0,
        tooLong,
        data:
          !tooLong && insights.data && habits.data && today.data
            ? toInsights(insights.data, habits.data, today.data.date)
            : undefined,
        error: all.find((query) => query.error)?.error ?? null,
        retry: () => {
          for (const query of all) {
            if (query.error) {
              void query.refetch()
            }
          }
        },
      }
    },
  })
}
