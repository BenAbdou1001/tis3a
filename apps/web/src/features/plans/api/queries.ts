import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import { hmIn, localDateIn } from '@/shared/lib/date'
import { loadPage } from '@/shared/lib/load-page'
import { adjacentWeek, weekOf, type Week } from '@/shared/lib/week'
import { weekTargetMinutes } from '../lib/allocation'
import type { PlanFormData } from '../types'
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

export const weekDaysOptions = ({ start, end }: Week) =>
  queryOptions({
    queryKey: plansKeys.days(start, end),
    queryFn: () => plansService.days(start, end),
    select: (dtos) => dtos.map(toPreviewDay),
  })

const blockSettingsOptions = () =>
  queryOptions({
    queryKey: plansKeys.blocks,
    queryFn: () => plansService.blocks(),
  })

const meOptions = () =>
  queryOptions({
    queryKey: plansKeys.me,
    queryFn: () => plansService.me(),
    staleTime: ME_STALE_MS,
  })

/** What the plan form of a week reads. */
export async function prefetchPlanForm(
  queryClient: QueryClient,
  weekStart: string,
) {
  const { settings } = await queryClient.ensureQueryData(meOptions())
  await loadPage(
    queryClient.ensureQueryData(planAreasOptions()),
    queryClient.ensureQueryData(openTasksOptions()),
    queryClient.ensureQueryData(weekDaysOptions(weekOf(weekStart, settings))),
    queryClient.ensureQueryData(blockSettingsOptions()),
    queryClient.ensureQueryData(
      planQueryOptions(adjacentWeek(weekStart, settings, -1).start),
    ),
  )
}

/** The route loader's prefetch: this week's plan and the form that makes it. */
export async function prefetchPlanWeek(queryClient: QueryClient) {
  const { settings } = await queryClient.ensureQueryData(meOptions())
  if (settings.timezone) {
    const weekStart = weekOf(localDateIn(settings.timezone), settings).start
    await loadPage(
      queryClient.ensureQueryData(planQueryOptions(weekStart)),
      prefetchPlanForm(queryClient, weekStart),
    )
  }
}

/** This week at the saved place. `null` while no place is saved. */
export const useCurrentWeek = () =>
  useQuery({
    ...meOptions(),
    select: ({ settings }) =>
      settings.timezone
        ? weekOf(localDateIn(settings.timezone), settings)
        : null,
  })

/**
 * Everything the plan form reads, in one state: `data` once all have loaded, else the first error or pending. The plan
 * of the week before `weekStart` gives the points to start from and its goal.
 */
export function usePlanFormData(weekStart: string) {
  const me = useQuery(meOptions())
  const settings = me.data?.settings
  const week = settings && weekOf(weekStart, settings)
  const previousWeek = settings && adjacentWeek(weekStart, settings, -1).start
  return useQueries({
    queries: [
      planAreasOptions(),
      openTasksOptions(),
      {
        ...weekDaysOptions(week ?? { start: '', end: '' }),
        enabled: week !== undefined,
      },
      {
        ...planQueryOptions(previousWeek ?? ''),
        enabled: previousWeek !== undefined,
      },
      blockSettingsOptions(),
    ],
    combine: ([areas, tasks, days, previous, blocks]) => {
      const all = [me, areas, tasks, days, previous, blocks]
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
        settings &&
        week &&
        days.data &&
        blocks.data &&
        previous.data !== undefined
      const data: PlanFormData | undefined = ready
        ? {
            week,
            areas: areas.data,
            tasks: tasks.data,
            weeklyTargetMinutes: weekTargetMinutes(
              settings.weeklyTargetMinutes,
              week,
            ),
            days: days.data,
            blocks: blocks.data,
            // No place yet: nothing of the week is behind.
            now: settings.timezone
              ? {
                  date: localDateIn(settings.timezone),
                  time: hmIn(settings.timezone, new Date()),
                }
              : { date: week.start, time: '00:00' },
            previous: previous.data,
          }
        : undefined
      return { data, error, retry }
    },
  })
}
