import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { useNow } from '@/shared/hooks/use-now'
import { loadPage } from '@/shared/lib/load-page'
import {
  adjacentPlannableWeek,
  adjacentWeek,
  weekLength,
  weekOf,
} from '@/shared/lib/week'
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

/** Whether the week before `thisWeek` was planned and never wrapped up. */
export function useIsLastWeekOpen(thisWeek: string | undefined): boolean {
  const settings = useQuery(meOptions()).data?.settings
  const lastWeek =
    settings && thisWeek !== undefined
      ? adjacentPlannableWeek(thisWeek, settings, -1).start
      : undefined
  const plan = useQuery({
    ...planOptions(lastWeek ?? ''),
    enabled: lastWeek !== undefined,
  })
  return plan.data?.status === 'active'
}

/** The start of the week a `?week=` falls in, else of this week (`me` is already cached by the app guard). */
export const useWeekStart = (week: string | undefined) =>
  useQuery({ ...meOptions(), select: (me) => toWeekStart(me, week) }).data

/**
 * The weeks the header links to (A1.8 FR-04: the short week before a week-start change too), and whether the week
 * shown is that short week (never planned, so the API also serves the week after it).
 */
export const useWeekNeighbours = (weekStart: string | undefined) =>
  useQuery({
    ...meOptions(),
    select: (me) =>
      weekStart === undefined
        ? undefined
        : {
            previous: adjacentWeek(weekStart, me.settings, -1).start,
            next: adjacentWeek(weekStart, me.settings, 1).start,
            isShort: weekLength(weekOf(weekStart, me.settings)) < 7,
          },
  }).data

/** The route loader's prefetch: the week and the area list it is joined with. */
export async function prefetchWeek(
  queryClient: QueryClient,
  week: string | undefined,
): Promise<void> {
  const me = await queryClient.ensureQueryData(meOptions())
  const weekStart = toWeekStart(me, week)
  await loadPage(
    queryClient.ensureQueryData(weekQueryOptions(weekStart)),
    queryClient.ensureQueryData(areasOptions()),
    // Only this week asks for the wrap-up of the one before it.
    weekStart === toWeekStart(me, undefined)
      ? queryClient.ensureQueryData(
          planOptions(adjacentPlannableWeek(weekStart, me.settings, -1).start),
        )
      : Promise.resolve(),
  )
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
  const now = useNow()
  const settings = useQuery(meOptions()).data?.settings
  return settings && toWeekClock(settings.timezone, new Date(now))
}
