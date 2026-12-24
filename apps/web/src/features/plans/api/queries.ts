import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { loadPage } from '@/shared/lib/load-page'
import {
  addDays,
  adjacentPlannableWeek,
  currentWeekStart,
} from '@/shared/lib/week'
import type { PlanFormData, PlanFormMode } from '../types'
import { plansKeys } from './keys'
import { toPlan, toPlanArea, toPlanTask, toPreviewDay } from './mappers'
import { plansService } from './service'

const ME_STALE_MS = 5 * 60_000

export const planQueryOptions = (weekStart: string) =>
  queryOptions({
    queryKey: plansKeys.week(weekStart),
    queryFn: () => plansService.get(weekStart),
    select: (dto) => (dto ? toPlan(dto) : null),
  })

export const planAreasOptions = () =>
  queryOptions({
    queryKey: plansKeys.areas(),
    queryFn: () => plansService.areas(),
    select: (dtos) => dtos.map(toPlanArea),
  })

export const openTasksOptions = () =>
  queryOptions({
    queryKey: plansKeys.openTasks,
    queryFn: () => plansService.openTasks(),
    select: (dtos) => dtos.map(toPlanTask),
  })

export const weekDaysOptions = (weekStart: string) => {
  const to = addDays(weekStart, 6)
  return queryOptions({
    queryKey: plansKeys.days(weekStart, to),
    queryFn: () => plansService.days(weekStart, to),
    select: (dtos) => dtos.map(toPreviewDay),
  })
}

/** What the plan form of a week reads. */
export const prefetchPlanForm = (queryClient: QueryClient, weekStart: string) =>
  loadPage(
    queryClient.ensureQueryData(planAreasOptions()),
    queryClient.ensureQueryData(openTasksOptions()),
    queryClient.ensureQueryData(weekDaysOptions(weekStart)),
  )

/** The route loader's prefetch: this week's plan and the form that makes it. */
export async function prefetchPlanWeek(queryClient: QueryClient) {
  const { settings } = await queryClient.ensureQueryData(weeklyTargetOptions())
  if (settings.timezone) {
    const weekStart = currentWeekStart(settings.timezone, settings)
    await loadPage(
      queryClient.ensureQueryData(planQueryOptions(weekStart)),
      prefetchPlanForm(queryClient, weekStart),
    )
  }
}

/** The week a first plan is for: this week at the saved place. `null` while no place is saved. */
export const useCurrentWeekStart = () =>
  useQuery({
    queryKey: plansKeys.me,
    queryFn: () => plansService.me(),
    select: ({ settings }) =>
      settings.timezone ? currentWeekStart(settings.timezone, settings) : null,
    staleTime: ME_STALE_MS,
  })

export const weeklyTargetOptions = () =>
  queryOptions({
    queryKey: plansKeys.me,
    queryFn: () => plansService.me(),
    select: (me) => me.settings.weeklyTargetMinutes,
    staleTime: ME_STALE_MS,
  })

/**
 * Everything the plan form reads, in one state: `data` once all have loaded, else the first error or pending.
 * `next` also reads the plannable week before `weekStart` (the short week of a week-start change is skipped), for its
 * points and goal.
 */
export function usePlanFormData(weekStart: string, mode: PlanFormMode) {
  const previousWeek = useQuery({
    queryKey: plansKeys.me,
    queryFn: () => plansService.me(),
    select: (me) => adjacentPlannableWeek(weekStart, me.settings, -1).start,
    staleTime: ME_STALE_MS,
  }).data
  return useQueries({
    queries: [
      planAreasOptions(),
      openTasksOptions(),
      weeklyTargetOptions(),
      weekDaysOptions(weekStart),
      {
        ...planQueryOptions(previousWeek ?? ''),
        enabled: mode === 'next' && previousWeek !== undefined,
      },
    ],
    combine: ([areas, tasks, target, days, previous]) => {
      const all = [areas, tasks, target, days, previous]
      const error = all.find((query) => query.error)?.error ?? null
      const retry = () => {
        for (const query of all) {
          if (query.error) {
            void query.refetch()
          }
        }
      }
      const ready =
        areas.data &&
        tasks.data &&
        target.data !== undefined &&
        days.data &&
        (mode === 'first' || previous.data !== undefined)
      const data: PlanFormData | undefined = ready
        ? {
            areas: areas.data,
            tasks: tasks.data,
            weeklyTargetMinutes: target.data,
            days: days.data,
            previous: mode === 'next' ? (previous.data ?? null) : null,
          }
        : undefined
      return { data, error, retry }
    },
  })
}
