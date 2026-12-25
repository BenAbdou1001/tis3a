import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { SHARE_LINK_MINUTES } from '@tis3a/contracts'
import type { ShareFormat } from '@tis3a/contracts'
import { addDays } from '@/shared/lib/week'
import type { Close, ShareImage } from '../types'
import { closeKeys } from './keys'
import { toClosePreview } from './mappers'
import { closeService } from './service'

/** Each share request waits up to 2 s on the server: five of them give the render 10 s. */
const SHARE_POLLS = 5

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

/** Asks for the image in `format`, sends the same request again while it renders, then fetches the PNG. */
export const useShareImage = ({ id, date }: Close, format: ShareFormat) =>
  useQuery({
    queryKey: closeKeys.share(id, format),
    queryFn: async (): Promise<ShareImage> => {
      for (let poll = 0; poll < SHARE_POLLS; poll++) {
        const share = await closeService.share(id, { format })
        if (share.status === 'ready') {
          const png = await closeService.image(share.url)
          return {
            url: share.url,
            file: new File([png], `tis3a-${date}-${format}.png`, {
              type: 'image/png',
            }),
          }
        }
      }
      throw new Error('The share image is still rendering')
    },
    // The server has tried three times already.
    retry: false,
    // Asked for again before the link runs out.
    staleTime: (SHARE_LINK_MINUTES - 5) * 60_000,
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
