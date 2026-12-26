import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQueries, useQuery } from '@tanstack/react-query'
import type { MeDto } from '@tis3a/contracts'
import { hmIn, localDateIn } from '@/shared/lib/date'
import { loadPage } from '@/shared/lib/load-page'
import { adjacentWeek, weekOf, weekdayOf, type Week } from '@/shared/lib/week'
import {
  useFirstWeek,
  useFirstWeekStore,
} from '@/shared/stores/first-week-store'
import type { FirstWeek } from '@/shared/stores/first-week-store'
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
  /** The user, when just changed and not in the cache yet. */
  me?: MeDto,
) {
  const { settings } = me ?? (await queryClient.ensureQueryData(meOptions()))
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

/** The first day to plan: today, or the next one when the user joined after Isha. `null`: no place yet. */
const dayToPlan = ({ settings }: MeDto, { from }: FirstWeek) => {
  if (!settings.timezone) {
    return null
  }
  const today = localDateIn(settings.timezone)
  return from && from > today ? from : today
}

/** The week of that day. */
const weekToPlan = (me: MeDto, first: FirstWeek) => {
  const day = dayToPlan(me, first)
  return day === null ? null : weekOf(day, me.settings)
}

/** The route loader's prefetch: the plan of the week and the form that makes it. */
export async function prefetchPlanWeek(queryClient: QueryClient) {
  const me = await queryClient.ensureQueryData(meOptions())
  const { owner, week: first } = useFirstWeekStore.getState()
  const week = weekToPlan(
    me,
    owner === me.id ? first : { ...first, from: null },
  )
  if (week) {
    await loadPage(
      queryClient.ensureQueryData(planQueryOptions(week.start)),
      prefetchPlanForm(queryClient, week.start),
    )
  }
}

/** The week the planning page plans, whose user it is, and how far they are with their first one. */
export function usePlanWeek() {
  const me = useQuery(meOptions())
  const first = useFirstWeek(me.data?.id)
  return {
    owner: me.data?.id,
    first,
    day: me.data && dayToPlan(me.data, first),
    week: me.data && weekToPlan(me.data, first),
    error: me.error,
    refetch: me.refetch,
  }
}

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
            weekStartDow: settings.weekStartNext?.dow ?? settings.weekStartDow,
            areas: areas.data,
            tasks: tasks.data,
            weeklyTargetMinutes: weekTargetMinutes(
              settings.weeklyTargetMinutes,
              week,
            ),
            days: days.data.map((day) => ({
              ...day,
              off: settings.daysOff.includes(weekdayOf(day.date)),
            })),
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
