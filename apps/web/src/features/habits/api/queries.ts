import { queryOptions, useQuery } from '@tanstack/react-query'
import { habitsKeys } from './keys'
import { toHabit, toHabitBlocks } from './mappers'
import { habitsService } from './service'

export const habitsListOptions = () =>
  queryOptions({
    queryKey: habitsKeys.lists(),
    queryFn: () => habitsService.list(),
    select: (dtos) => dtos.map(toHabit),
  })

export const useHabitsList = () => useQuery(habitsListOptions())

/** The last 365 days of a habit, for the sheet's heatmap and on-time line. */
export const useHabitHistory = (id: string) =>
  useQuery({
    queryKey: habitsKeys.history(id),
    queryFn: () => habitsService.history(id),
  })

/** Today's ten blocks with their times: one fetch shared with the Today page. */
export const useHabitBlocks = () =>
  useQuery({
    queryKey: habitsKeys.today,
    queryFn: () => habitsService.today(),
    select: toHabitBlocks,
  })
