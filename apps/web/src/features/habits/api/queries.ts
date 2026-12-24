import type { QueryClient } from '@tanstack/react-query'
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

/** The last 365 days of a habit, for its heatmap and on-time line. */
const historyOptions = (id: string) =>
  queryOptions({
    queryKey: habitsKeys.history(id),
    queryFn: () => habitsService.history(id),
  })

export const useHabitHistory = (id: string) => useQuery(historyOptions(id))

/** For the Insights loader: the habits, with the days of the first one (the tab that opens). */
export async function prefetchHabitStreaks(queryClient: QueryClient) {
  const habits = await queryClient.ensureQueryData(habitsListOptions())
  const first = habits.at(0)
  if (first) {
    await queryClient.ensureQueryData(historyOptions(first.id))
  }
}

/** Today's ten blocks with their times: one fetch shared with the Today page. */
export const useHabitBlocks = () =>
  useQuery({
    queryKey: habitsKeys.today,
    queryFn: () => habitsService.today(),
    select: toHabitBlocks,
  })
