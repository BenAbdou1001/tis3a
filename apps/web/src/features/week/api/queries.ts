import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { weekKeys } from './keys'
import { adjacentWeek, weekLength, weekOf } from '@/shared/lib/week'
import {
  toFocusBands,
  toFocusBlocks,
  toWeekHabit,
  toWeekStart,
  toWeekView,
} from './mappers'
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
  const weekStart = toWeekStart(
    await queryClient.ensureQueryData(meOptions()),
    week,
  )
  await Promise.all([
    queryClient.prefetchQuery(weekQueryOptions(weekStart)),
    queryClient.prefetchQuery(areasOptions()),
  ])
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

export const useWeekHabits = () =>
  useQuery({
    queryKey: weekKeys.habits,
    queryFn: () => weekService.habits(),
    select: (dtos) => dtos.map(toWeekHabit),
  })

/** The week's focus blocks per date, for the time log's bands. */
export const useFocusBands = (weekStart: string, to: string) => {
  return useQuery({
    queryKey: weekKeys.days(weekStart, to),
    queryFn: () => weekService.days(weekStart, to),
    select: toFocusBands,
  })
}

export const useFocusBlocks = () =>
  useQuery({
    queryKey: weekKeys.blocks,
    queryFn: () => weekService.blocks(),
    select: toFocusBlocks,
  })
