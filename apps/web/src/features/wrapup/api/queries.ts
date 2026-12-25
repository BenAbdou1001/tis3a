import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import type { ShareFormat } from '@tis3a/contracts'
import { loadPage } from '@/shared/lib/load-page'
import { SHARE_STALE_MS, loadShareImage } from '@/shared/lib/share-image'
import { wrapupKeys } from './keys'
import { toRecap, toWrapUpWeek, weeksOf } from './mappers'
import { wrapupService } from './service'

const ME_STALE_MS = 5 * 60_000

const meOptions = () =>
  queryOptions({
    queryKey: wrapupKeys.me,
    queryFn: () => wrapupService.me(),
    staleTime: ME_STALE_MS,
  })

const todayOptions = () =>
  queryOptions({
    queryKey: wrapupKeys.today,
    queryFn: () => wrapupService.today(),
  })

const planOptions = (weekStart: string) =>
  queryOptions({
    queryKey: wrapupKeys.plan(weekStart),
    queryFn: () => wrapupService.plan(weekStart),
  })

const recapOptions = (weekStart: string) =>
  queryOptions({
    queryKey: wrapupKeys.recap(weekStart),
    queryFn: () => wrapupService.recap(weekStart),
  })

const areasOptions = () =>
  queryOptions({
    queryKey: wrapupKeys.areas,
    queryFn: () => wrapupService.areas(),
  })

/** The route loader's prefetch: the week to wrap up, its recap and the area list it is joined with. Gives the week to plan next. */
export async function prefetchWrapUp(
  queryClient: QueryClient,
): Promise<string> {
  const [me, today] = await Promise.all([
    queryClient.ensureQueryData(meOptions()),
    queryClient.ensureQueryData(todayOptions()),
  ])
  const { thisWeek, lastWeek } = weeksOf(me, today)
  const [lastPlan, thisPlan] = await Promise.all([
    queryClient.ensureQueryData(planOptions(lastWeek)),
    queryClient.ensureQueryData(planOptions(thisWeek)),
  ])
  const week = toWrapUpWeek(me, today, lastPlan, thisPlan)
  await loadPage(
    queryClient.ensureQueryData(recapOptions(week.weekStart)),
    queryClient.ensureQueryData(areasOptions()),
  )
  return week.nextWeekStart
}

/** The week to wrap up: `data` once its inputs have loaded, else the first error (with a retry) or pending. */
export function useWrapUpWeek() {
  const me = useQuery(meOptions())
  const today = useQuery(todayOptions())
  const weeks = me.data && today.data ? weeksOf(me.data, today.data) : null
  return useQueries({
    queries: [
      // Not '' twice: two queries under one key.
      { ...planOptions(weeks?.lastWeek ?? 'last'), enabled: weeks !== null },
      { ...planOptions(weeks?.thisWeek ?? ''), enabled: weeks !== null },
    ],
    combine: ([lastPlan, thisPlan]) => {
      const all = [me, today, lastPlan, thisPlan]
      return {
        data:
          me.data &&
          today.data &&
          lastPlan.data !== undefined &&
          thisPlan.data !== undefined
            ? toWrapUpWeek(me.data, today.data, lastPlan.data, thisPlan.data)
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

/** The recap joined with the areas: `data` once both have loaded, else the first error (with a retry) or pending. */
export function useRecap(weekStart: string | undefined) {
  return useQueries({
    queries: [
      { ...recapOptions(weekStart ?? ''), enabled: weekStart !== undefined },
      areasOptions(),
    ],
    combine: ([recap, areas]) => ({
      data:
        recap.data && areas.data ? toRecap(recap.data, areas.data) : undefined,
      error: recap.error ?? areas.error,
      retry: () => {
        for (const query of [recap, areas]) {
          if (query.error) {
            void query.refetch()
          }
        }
      },
    }),
  })
}

/** The share image of a week in `format`. */
export const useWeekImage = (weekStart: string, format: ShareFormat) =>
  useQuery({
    queryKey: wrapupKeys.share(weekStart, format),
    queryFn: () =>
      loadShareImage(
        () => wrapupService.share(weekStart, { format }),
        wrapupService.image,
        `week-${weekStart}-${format}`,
      ),
    // The server has tried three times already.
    retry: false,
    staleTime: SHARE_STALE_MS,
  })
