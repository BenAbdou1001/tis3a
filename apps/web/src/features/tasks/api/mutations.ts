import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import type { Task, TaskFormValues } from '../types'
import { staleAfterTaskChange } from './keys'
import { toCreateRequest, toTask, toUpdateRequest } from './mappers'
import { tasksService } from './service'

const refresh = (queryClient: QueryClient) =>
  Promise.all(
    staleAfterTaskChange.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  )

export const useCreateTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: TaskFormValues) =>
      toTask(await tasksService.create(toCreateRequest(values))),
    onSuccess: () => refresh(queryClient),
  })
}

export const useUpdateTask = (id: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: TaskFormValues) =>
      toTask(await tasksService.update(id, toUpdateRequest(values))),
    onSuccess: () => refresh(queryClient),
  })
}

/** Re-creates a deleted task with the same fields, in the same area (a new id: sessions keep their own link). */
async function restore(task: Task): Promise<void> {
  const created = await tasksService.create(toCreateRequest(task))
  if (task.done) {
    await tasksService.update(created.id, { done: true })
  }
}

/** Deletes at once; the toast's Undo is the safety net (react.md §6: Undo, not a confirmation). */
export const useDeleteTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (task: Task) => tasksService.remove(task.id),
    onSuccess: async (_result, task) => {
      toast(t('tasks.editor.deleted'), {
        action: {
          label: t('common.undo'),
          onClick: () =>
            void restore(task)
              .catch(() => toast(t('common.failed')))
              // Even a half-done restore (created, not yet marked done) changed the lists.
              .finally(() => refresh(queryClient)),
        },
      })
      await refresh(queryClient)
    },
  })
}
