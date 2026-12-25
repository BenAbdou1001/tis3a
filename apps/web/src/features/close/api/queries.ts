import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQuery } from '@tanstack/react-query'
import type { ShareFormat } from '@tis3a/contracts'
import { SHARE_STALE_MS, loadShareImage } from '@/shared/lib/share-image'
import { addDays } from '@/shared/lib/week'
import type { Close } from '../types'
import { closeKeys } from './keys'
import { toClosePreview } from './mappers'
import { closeService } from './service'

export const closePreviewOptions = (date: string) =>
  queryOptions({
    queryKey: closeKeys.preview(date),
    queryFn: () => closeService.preview(date),
    select: toClosePreview,
  })

/** The day whose close is open: today from Isha on, before that yesterday (the API answers until today's Isha). */
export const closableDate = (today: string, afterIsha: boolean) =>
  afterIsha ? today : addDays(today, -1)

export const useClosePreview = (date: string) =>
  useQuery(closePreviewOptions(date))

/** The share image of a close in `format`. */
export const useShareImage = ({ id, date }: Close, format: ShareFormat) =>
  useQuery({
    queryKey: closeKeys.share(id, format),
    queryFn: () =>
      loadShareImage(
        () => closeService.share(id, { format }),
        closeService.image,
        `${date}-${format}`,
      ),
    // The server has tried three times already.
    retry: false,
    staleTime: SHARE_STALE_MS,
  })

/** For the Today loader: the close of the day it can offer, so its card comes with the page. */
export async function prefetchClosePreview(queryClient: QueryClient) {
  const today = await queryClient.ensureQueryData({
    queryKey: closeKeys.today,
    queryFn: () => closeService.today(),
  })
  const isha = today.prayers.find(({ name }) => name === 'isha')
  await queryClient.ensureQueryData(
    closePreviewOptions(
      closableDate(
        today.date,
        isha !== undefined &&
          Date.parse(today.serverNow) >= Date.parse(isha.at),
      ),
    ),
  )
}
