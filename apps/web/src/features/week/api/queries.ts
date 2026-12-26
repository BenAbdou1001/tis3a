import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { useNow } from '@/shared/hooks/use-now'
import { loadPage } from '@/shared/lib/load-page'
import { adjacentWeek } from '@/shared/lib/week'
import type { WeekClock } from '../types'
import { weekKeys } from './keys'
import { toWeekClock, toWeekStart, toWeekView } from './mappers'
import { weekService } from './service'

const ME_STALE_MS = 5 * 60_000

export const weekQueryOptions = (weekStart: string) =>
  queryOptions({
    queryKey: weekKeys.week(weekStart),
    queryFn: () => weekService.get(weekStart),
  })

const areasOptions = () =>
  queryOptions({
    queryKey: weekKeys.areas,
    queryFn: () => weekService.areas(),
  })

const meOptions = () =>
  queryOptions({
    queryKey: weekKeys.me,
    queryFn: () => weekService.me(),
    staleTime: ME_STALE_MS,
  })

const planOptions = (weekStart: string) =>
  queryOptions({
    queryKey: weekKeys.plan(weekStart),
    queryFn: () => weekService.plan(weekStart),
  })

/** The signed-in user's id; `undefined` until known. */
export const useWeekOwner = () => useQuery(meOptions()).data?.id

/** Whether the week before `thisWeek` was planned and never wrapped up. */
export function useIsLastWeekOpen(thisWeek: string | undefined): boolean {
  const settings = useQuery(meOptions()).data?.settings
  const lastWeek =
    settings && thisWeek !== undefined
      ? adjacentWeek(thisWeek, settings, -1).start
      : undefined
  const plan = useQuery({
    ...planOptions(lastWeek ?? ''),
    enabled: lastWeek !== undefined,
  })
  return plan.data?.status === 'active'
}

/**
 * The week to show: the one a `?week=` falls in, else this week, or the next while only that one is planned (a first
 * plan made on the last evening of a week). `plannedNext` is that next week, on this week too.
 */
export function useShownWeek(week: string | undefined) {
  const me = useQuery(meOptions()).data
  const current = me && toWeekStart(me, undefined)
  const asked = me && toWeekStart(me, week)
  const next = me && current && adjacentWeek(current, me.settings, 1).start
  const isThisWeek = asked !== undefined && asked === current
  const now = useQuery({
    ...weekQueryOptions(current ?? ''),
    enabled: isThisWeek,
  })
  const isUnplanned = isThisWeek && now.data?.plan === null
  const ahead = useQuery({ ...planOptions(next ?? ''), enabled: isUnplanned })
  const plannedNext = isUnplanned && ahead.data ? next : undefined
  const isDeciding =
    week === undefined &&
    isThisWeek &&
    (now.isPending || (isUnplanned && ahead.isPending))
  return {
    current,
    plannedNext,
    weekStart: isDeciding
      ? undefined
      : week === undefined
        ? (plannedNext ?? asked)
        : asked,
  }
}

/** The weeks the header links to (A1.8 FR-04: a short week too). */
export const useWeekNeighbours = (weekStart: string | undefined) =>
  useQuery({
    ...meOptions(),
    select: (me) =>
      weekStart === undefined
        ? undefined
        : {
            previous: adjacentWeek(weekStart, me.settings, -1).start,
            next: adjacentWeek(weekStart, me.settings, 1).start,
          },
  }).data

/** The route loader's prefetch: the week and the area list it is joined with. */
export async function prefetchWeek(
  queryClient: QueryClient,
  week: string | undefined,
): Promise<void> {
  const me = await queryClient.ensureQueryData(meOptions())
  const weekStart = toWeekStart(me, week)
  const isThisWeek = weekStart === toWeekStart(me, undefined)
  await loadPage(
    queryClient.ensureQueryData(weekQueryOptions(weekStart)),
    queryClient.ensureQueryData(areasOptions()),
    // Only this week asks for the wrap-up of the one before it.
    isThisWeek
      ? queryClient.ensureQueryData(
          planOptions(adjacentWeek(weekStart, me.settings, -1).start),
        )
      : Promise.resolve(),
  )
  const shown = queryClient.getQueryData(weekQueryOptions(weekStart).queryKey)
  if (isThisWeek && shown?.plan === null) {
    const next = adjacentWeek(weekStart, me.settings, 1).start
    await loadPage(
      queryClient
        .ensureQueryData(planOptions(next))
        .then((plan) =>
          plan ? queryClient.ensureQueryData(weekQueryOptions(next)) : null,
        ),
    )
  }
}

/** The week joined with the areas: `data` once both have loaded, else the first error (with a retry) or pending. */
export function useWeekView(weekStart: string | undefined) {
  return useQueries({
    queries: [
      {
        ...weekQueryOptions(weekStart ?? ''),
        enabled: weekStart !== undefined,
      },
      areasOptions(),
    ],
    combine: ([week, areas]) => ({
      data:
        week.data && areas.data ? toWeekView(week.data, areas.data) : undefined,
      error: week.error ?? areas.error,
      retry: () => {
        for (const query of [week, areas]) {
          if (query.error) {
            void query.refetch()
          }
        }
      },
    }),
  })
}

/** Now at the user's place, moving on with the device clock; `undefined` until the user is known. */
export const useWeekClock = (): WeekClock | undefined => {
  const me = useQuery(meOptions())
  const now = useNow(me.dataUpdatedAt)
  const settings = me.data?.settings
  return settings && toWeekClock(settings.timezone, new Date(now))
}
