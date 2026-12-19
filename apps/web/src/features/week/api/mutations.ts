import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { TaskDto, WeekDto } from '@tis3a/contracts'
import { errorMessage } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { staleAfterTask, weekKeys } from './keys'
import { weekService } from './service'

/** The done circle: instant (optimistic on the week shown), rolled back on error. */
export function useSetTaskDone(weekStart: string) {
  const queryClient = useQueryClient()
  const key = weekKeys.week(weekStart)
  return useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      weekService.updateTask(id, { done }),
    onMutate: async ({ id, done }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<WeekDto>(key)
      const patch = (task: TaskDto): TaskDto =>
        task.id === id
          ? {
              ...task,
              doneAt: done ? new Date().toISOString() : null,
              // The server derives the rest again on the refetch.
              state: done ? 'done' : 'pending',
            }
          : task
      queryClient.setQueryData<WeekDto>(key, (week) =>
        week
          ? {
              ...week,
              // The goal counter reads the plan's goal tasks: move it with the row.
              plan: week.plan
                ? { ...week.plan, goalTasks: week.plan.goalTasks.map(patch) }
                : null,
              areas: week.areas.map((area) => ({
                ...area,
                tasks: area.tasks.map(patch),
              })),
            }
          : week,
      )
      return { previous }
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(key, context?.previous)
      toast(errorMessage(error))
    },
    onSettled: () =>
      Promise.all(
        staleAfterTask.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}
