import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { loadPage } from '@/shared/lib/load-page'
import { adjacentWeek, weekOf } from '@/shared/lib/week'
import { useFirstWeek } from '@/shared/stores/first-week-store'
import { todayKeys } from './keys'
import { toToday, toTodayArea, toTodayTask } from './mappers'
import { todayService } from './service'

export const todayQueryOptions = () =>
  queryOptions({
    queryKey: todayKeys.all,
    queryFn: () => todayService.get(),
    select: toToday,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  })

export const useToday = () => useQuery(todayQueryOptions())

const ME_STALE_MS = 5 * 60_000

const meOptions = () =>
  queryOptions({
    queryKey: todayKeys.me,
    queryFn: () => todayService.me(),
    staleTime: ME_STALE_MS,
  })

const planOptions = (weekStart: string) =>
  queryOptions({
    queryKey: todayKeys.plan(weekStart),
    queryFn: () => todayService.plan(weekStart),
  })

const areasOptions = () =>
  queryOptions({
    queryKey: todayKeys.areas,
    queryFn: () => todayService.areas(),
    select: (dtos) => dtos.map(toTodayArea),
  })

const tasksOptions = () =>
  queryOptions({
    queryKey: todayKeys.tasks,
    queryFn: () => todayService.tasks(),
    select: (dtos) => dtos.map(toTodayTask),
  })

/** The plans that say whether a wrap-up is due. */
async function prefetchWrapUpDue(queryClient: QueryClient) {
  const [{ settings }, { date }] = await Promise.all([
    queryClient.ensureQueryData(meOptions()),
    queryClient.ensureQueryData(todayQueryOptions()),
  ])
  const week = weekOf(date, settings)
  const lastWeek = adjacentWeek(week.start, settings, -1).start
  await loadPage(
    queryClient.ensureQueryData(planOptions(lastWeek)),
    week.end === date
      ? queryClient.ensureQueryData(planOptions(week.start))
      : Promise.resolve(),
  )
}

/** The route loader's prefetch: the day, its areas and tasks, and the plans behind the wrap-up card. */
export const prefetchToday = (queryClient: QueryClient) =>
  loadPage(
    prefetchWrapUpDue(queryClient),
    queryClient.ensureQueryData(areasOptions()),
    queryClient.ensureQueryData(tasksOptions()),
  )

/**
 * Which wrap-up Today offers: `lastWeek` while last week's plan is still open (never wrapped up), `thisWeek` on the
 * last day of the week until its plan is wrapped, else `null`.
 */
export function useWrapUpDue(date: string): 'lastWeek' | 'thisWeek' | null {
  const me = useQuery(meOptions())
  const settings = me.data?.settings
  const week = settings === undefined ? undefined : weekOf(date, settings)
  const thisWeek = week?.start ?? date
  const lastWeek =
    settings === undefined ? date : adjacentWeek(thisWeek, settings, -1).start
  const lastDay = week?.end === date
  const lastPlan = useQuery({
    ...planOptions(lastWeek),
    enabled: week !== undefined,
  })
  const thisPlan = useQuery({
    ...planOptions(thisWeek),
    enabled: lastDay,
  })
  if (lastPlan.data?.status === 'active') {
    return 'lastWeek'
  }
  return lastDay && thisPlan.data?.status === 'active' ? 'thisWeek' : null
}

/**
 * Whose day it is, how far they are with their first week, and whether Today must offer to plan it: its form was left
 * half-way, or nothing was ever planned (no area). A plan made since, on any device, ends it.
 */
export function useFirstWeekGuide(date: string | undefined) {
  const me = useQuery(meOptions())
  const areas = useQuery(areasOptions())
  const first = useFirstWeek(me.data?.id)
  const open = first.step !== null || areas.data?.length === 0
  // Tonight belongs to nothing planned yet: the plan to look for is the one that starts after it.
  const from =
    date && first.from && first.from > date ? first.from : (date ?? '')
  const plan = useQuery({
    ...planOptions(
      me.data && from ? weekOf(from, me.data.settings).start : from,
    ),
    enabled: me.data !== undefined && from !== '' && open,
  })
  return { owner: me.data?.id, first, isDue: open && plan.data === null }
}

export const useTodayAreas = () => useQuery(areasOptions())

/** Every task: the picker offers the open ones, a running timer names its own by id. */
export const useTodayTasks = () => useQuery(tasksOptions())
