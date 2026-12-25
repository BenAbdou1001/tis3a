import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { HabitDto, TodayDto } from '@tis3a/contracts'
import { errorMessage } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import type { HabitFormValues } from '../types'
import { habitsKeys, staleAfterHabit } from './keys'
import { checkedNow, toHabit } from './mappers'
import { habitsService } from './service'

const refresh = (queryClient: QueryClient) =>
  Promise.all(
    staleAfterHabit.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  )

/** Writes one habit into the list and into the cached Today (its list, and "Habit time" once it is done). */
const putHabit = (queryClient: QueryClient, habit: HabitDto) => {
  const swap = (list: HabitDto[]) =>
    list.map((entry) => (entry.id === habit.id ? habit : entry))
  queryClient.setQueryData<HabitDto[]>(
    habitsKeys.lists(),
    (list) => list && swap(list),
  )
  queryClient.setQueryData<TodayDto>(
    habitsKeys.today,
    (today) =>
      today && {
        ...today,
        habits: swap(today.habits),
        now:
          today.now.habit?.id === habit.id &&
          (habit.status === 'done' || habit.status === 'late')
            ? { ...today.now, habit: null }
            : today.now,
      },
  )
}

/** Creates the habit (`id` absent) or updates it. */
export const useSaveHabit = (id?: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: HabitFormValues) => {
      const body = { ...values, name: values.name.trim() }
      return toHabit(
        await (id
          ? habitsService.update(id, body)
          : habitsService.create(body)),
      )
    },
    onSuccess: () => refresh(queryClient),
  })
}

/** Deletes the habit; the API keeps its checks but nothing brings it back, so the caller confirms first. */
export const useDeleteHabit = (id: string, onDeleted: () => void) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => habitsService.remove(id),
    // Close first: refreshed lists without the habit would turn the open editor into "not found".
    onSuccess: () => {
      onDeleted()
      return refresh(queryClient)
    },
  })
}

/**
 * Checks a habit off for today, or undoes today's check (FR-04). The check is an instant control: optimistic, rolled
 * back on an error (data-layer); the undo waits for the server. With `date` (yesterday, until today's Isha) today's own state
 * does not change, so nothing is written ahead.
 */
export const useToggleHabit = (date?: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      done
        ? habitsService.check(id, { date })
        : habitsService.uncheck(id, { date }),
    onMutate: async ({ id, done }) => {
      if (!done || date) {
        return undefined
      }
      await Promise.all(
        staleAfterHabit.map((queryKey) =>
          queryClient.cancelQueries({ queryKey }),
        ),
      )
      const list = queryClient.getQueryData<HabitDto[]>(habitsKeys.lists())
      const today = queryClient.getQueryData<TodayDto>(habitsKeys.today)
      const habit = [...(today?.habits ?? []), ...(list ?? [])].find(
        (entry) => entry.id === id,
      )
      if (habit) {
        putHabit(queryClient, checkedNow(habit))
      }
      return { habit }
    },
    onSuccess: (habit) => putHabit(queryClient, habit),
    onError: (error, _variables, before) => {
      // Only the failed habit goes back: another check made meanwhile keeps its state.
      if (before?.habit) {
        putHabit(queryClient, before.habit)
      }
      toast(errorMessage(error))
    },
    onSettled: () => refresh(queryClient),
  })
}
