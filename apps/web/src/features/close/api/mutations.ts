import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ClosePreviewDto, ShareFormat } from '@tis3a/contracts'
import { errorMessage } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import type { ShareImage } from '../types'
import { closeKeys } from './keys'
import { closeService } from './service'

/** Each share request waits up to 2 s on the server: five of them give the render 10 s. */
const SHARE_POLLS = 5

export const useCloseDay = (date: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (note: string) =>
      closeService.create({
        date,
        // The sky always ends on the share card.
        mode: 'share',
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    onSuccess: (close) => {
      // The card and the closing sky read the close from the preview: write it in before the refetch.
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

/** Asks for the card in `format`, sends the same request again while it renders, then fetches the PNG. */
export const useShareImage = (closeId: string, date: string) =>
  useMutation({
    mutationFn: async (format: ShareFormat): Promise<ShareImage> => {
      for (let poll = 0; poll < SHARE_POLLS; poll++) {
        const share = await closeService.share(closeId, { format })
        if (share.status === 'ready') {
          const png = await closeService.image(share.url)
          return {
            url: share.url,
            expiresAt: Date.parse(share.expiresAt),
            file: new File([png], `tis3a-${date}-${format}.png`, {
              type: 'image/png',
            }),
          }
        }
      }
      throw new Error('The share image is still rendering')
    },
  })
