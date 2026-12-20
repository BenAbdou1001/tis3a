import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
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

const areasOptions = () =>
  queryOptions({
    queryKey: insightsKeys.areas,
    queryFn: () => insightsService.areas(),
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
  await Promise.all([
    queryClient.prefetchQuery(meOptions()),
    queryClient.prefetchQuery(todayOptions()),
  ])
  const me = queryClient.getQueryData(meOptions().queryKey)
  const today = queryClient.getQueryData(todayOptions().queryKey)
  if (!me || !today) {
    return
  }
  const range = rangeOf(search, today.date, me.settings.weekStartDow)
  await Promise.all([
    isTooLong(range) ? null : queryClient.prefetchQuery(insightsOptions(range)),
    queryClient.prefetchQuery(areasOptions()),
    queryClient.prefetchQuery(habitsOptions()),
  ])
}

/**
 * The period's dates and figures. A range over the limit is never sent (`tooLong`); otherwise `data` once every input
 * has loaded, else the first error (with a retry) or pending.
 */
export function useInsights(search: InsightsSearch) {
  const me = useQuery(meOptions())
  const today = useQuery(todayOptions())
  const range =
    me.data && today.data
      ? rangeOf(search, today.data.date, me.data.settings.weekStartDow)
      : null
  const tooLong = range !== null && isTooLong(range)
  return useQueries({
    queries: [
      {
        ...insightsOptions(range ?? { from: '', to: '' }),
        enabled: range !== null && !tooLong,
      },
      areasOptions(),
      habitsOptions(),
    ],
    combine: ([insights, areas, habits]) => {
      const all = tooLong ? [me, today] : [me, today, insights, areas, habits]
      return {
        range,
        today: today.data?.date,
        tooLong,
        data:
          !tooLong && insights.data && areas.data && habits.data
            ? toInsights(insights.data, areas.data, habits.data)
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
