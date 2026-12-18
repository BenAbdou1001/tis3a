import { queryOptions, useQueries } from '@tanstack/react-query'
import type { PlanFormData, PlanFormMode } from '../types'
import { addDays } from '../lib/allocation'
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

export const weeklyTargetOptions = () =>
  queryOptions({
    queryKey: plansKeys.me,
    queryFn: () => plansService.me(),
    select: (me) => me.settings.weeklyTargetMinutes,
    staleTime: ME_STALE_MS,
  })

/**
 * Everything the plan form reads, in one state: `data` once all have loaded, else the first error or pending.
 * `next` also reads the week before `weekStart`, for its points and goal.
 */
export function usePlanFormData(weekStart: string, mode: PlanFormMode) {
  return useQueries({
    queries: [
      planAreasOptions(),
      openTasksOptions(),
      weeklyTargetOptions(),
      weekDaysOptions(weekStart),
      {
        ...planQueryOptions(addDays(weekStart, -7)),
        enabled: mode === 'next',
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
