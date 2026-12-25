import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ClosePreviewDto } from '@tis3a/contracts'
import { errorMessage } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { closeKeys } from './keys'
import { closeService } from './service'

export const useCloseDay = (date: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (note: string) =>
      closeService.create({
        date,
        // The sky always ends on the share image.
        mode: 'share',
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    onSuccess: (close) => {
      // The closing sky reads the close from the preview: write it in before the refetch.
      queryClient.setQueryData<ClosePreviewDto>(
        closeKeys.preview(date),
        (preview) => preview && { ...preview, close },
      )
      return queryClient.invalidateQueries({ queryKey: closeKeys.all })
    },
  })
}

export const useUndoClose = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => closeService.undo(id),
    onError: (error) => toast(errorMessage(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: closeKeys.all }),
  })
}
