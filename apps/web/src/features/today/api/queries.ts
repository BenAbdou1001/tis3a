import { queryOptions, useQuery } from '@tanstack/react-query'
import { adjacentPlannableWeek, weekOf } from '@/shared/lib/week'
import { todayKeys } from './keys'
import { toGoalTaskIds, toToday, toTodayArea, toTodayTask } from './mappers'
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

/**
 * Which wrap-up Today offers: `lastWeek` while last week's plan is still open (never wrapped up), `thisWeek` on the
 * last day of the week until its plan is wrapped, else `null`.
 */
export function useWrapUpDue(date: string): 'lastWeek' | 'thisWeek' | null {
  const me = useQuery({
    queryKey: todayKeys.me,
    queryFn: () => todayService.me(),
    staleTime: ME_STALE_MS,
  })
  const settings = me.data?.settings
  const week = settings === undefined ? undefined : weekOf(date, settings)
  const thisWeek = week?.start ?? date
  // The previous plannable week: the short week before a week-start change has no plan to wrap up.
  const lastWeek =
    settings === undefined
      ? date
      : adjacentPlannableWeek(thisWeek, settings, -1).start
  const lastDay = week?.end === date
  const lastPlan = useQuery({
    queryKey: todayKeys.plan(lastWeek),
    queryFn: () => todayService.plan(lastWeek),
    enabled: week !== undefined,
  })
  const thisPlan = useQuery({
    queryKey: todayKeys.plan(thisWeek),
    queryFn: () => todayService.plan(thisWeek),
    enabled: lastDay,
  })
  if (lastPlan.data?.status === 'active') {
    return 'lastWeek'
  }
  return lastDay && thisPlan.data?.status === 'active' ? 'thisWeek' : null
}

export const useTodayAreas = () =>
  useQuery({
    queryKey: todayKeys.areas,
    queryFn: () => todayService.areas(),
    select: (dtos) => dtos.map(toTodayArea),
  })

export const useGoalTaskIds = () =>
  useQuery({
    queryKey: todayKeys.tasks,
    queryFn: () => todayService.tasks(),
    select: toGoalTaskIds,
  })

/** The same list as `useGoalTaskIds` (one fetch): the focus panel's tasks. */
export const useTodayTasks = () =>
  useQuery({
    queryKey: todayKeys.tasks,
    queryFn: () => todayService.tasks(),
    select: (dtos) => dtos.map(toTodayTask),
  })
