import { queryOptions, useQuery } from '@tanstack/react-query'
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
