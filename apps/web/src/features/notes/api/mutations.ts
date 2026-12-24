import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { NoteCreateRequest, NoteDto } from '@tis3a/contracts'
import { errorMessage, t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import type { Note } from '../types'
import { notesKeys, staleAfterNoteToTask } from './keys'
import { notesService } from './service'

export const useCreateNote = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: NoteCreateRequest) => notesService.create(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notesKeys.all }),
    onError: (error) => toast(errorMessage(error)),
  })
}

/** Ticks a note off at once (rolled back on an error); the toast's Undo brings it back. */
export const useFinishNote = () => {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: notesKeys.all })
  return useMutation({
    mutationFn: (id: string) => notesService.update(id, { done: true }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: notesKeys.lists() })
      const before = queryClient.getQueryData<NoteDto[]>(notesKeys.lists())
      queryClient.setQueryData<NoteDto[]>(notesKeys.lists(), (notes) =>
        notes?.filter((note) => note.id !== id),
      )
      return { before }
    },
    onSuccess: (_note, id) =>
      toast(t('notes.finished'), {
        action: {
          label: t('common.undo'),
          onClick: () =>
            void notesService
              .update(id, { done: false })
              .catch(() => toast(t('common.failed')))
              .finally(refresh),
        },
      }),
    onError: (error, _id, context) => {
      queryClient.setQueryData(notesKeys.lists(), context?.before)
      toast(errorMessage(error))
    },
    onSettled: refresh,
  })
}

/** Deletes at once; the toast's Undo writes the note again, dated today (react.md §6: Undo, not a confirmation). */
export const useDeleteNote = () => {
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: notesKeys.all })
  return useMutation({
    mutationFn: (note: Note) => notesService.remove(note.id),
    onSuccess: (_result, { text, areaId }) =>
      toast(t('notes.deleted'), {
        action: {
          label: t('common.undo'),
          onClick: () =>
            void notesService
              .create({ text, areaId: areaId ?? undefined })
              .catch(() => toast(t('common.failed')))
              .finally(refresh),
        },
      }),
    onError: (error) => toast(errorMessage(error)),
    onSettled: refresh,
  })
}

/** Turns a note into a task of this week; a general one needs the area to put it in. */
export const useNoteToTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ note, areaId }: { note: Note; areaId?: string }) =>
      notesService.toTask(note.id, { areaId }),
    onSuccess: () => toast(t('notes.becameTask')),
    onError: (error) => toast(errorMessage(error)),
    onSettled: () =>
      Promise.all(
        staleAfterNoteToTask.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}
