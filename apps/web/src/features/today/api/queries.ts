import { queryOptions, useQuery } from '@tanstack/react-query'
import { addDays, daysIntoWeek } from '@/shared/lib/week'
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
  const days =
    me.data === undefined
      ? undefined
      : daysIntoWeek(date, me.data.settings.weekStartDow)
  const thisWeek = addDays(date, -(days ?? 0))
  const lastWeek = addDays(thisWeek, -7)
  const lastPlan = useQuery({
    queryKey: todayKeys.plan(lastWeek),
    queryFn: () => todayService.plan(lastWeek),
    enabled: days !== undefined,
  })
  const thisPlan = useQuery({
    queryKey: todayKeys.plan(thisWeek),
    queryFn: () => todayService.plan(thisWeek),
    enabled: days === 6,
  })
  if (lastPlan.data?.status === 'active') {
    return 'lastWeek'
  }
  return days === 6 && thisPlan.data?.status === 'active' ? 'thisWeek' : null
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
