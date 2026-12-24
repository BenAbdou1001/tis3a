import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { closeKeys } from './keys'
import { toClosePreview } from './mappers'
import { closeService } from './service'

export const closePreviewOptions = (date: string) =>
  queryOptions({
    queryKey: closeKeys.preview(date),
    queryFn: () => closeService.preview(date),
    select: toClosePreview,
  })

/** The day's close; asked only from Isha, before it the API answers 422 `closes.tooEarly`. */
export const useClosePreview = (date: string, enabled: boolean) =>
  useQuery({ ...closePreviewOptions(date), enabled })

/** For the Today loader: the day's close once Isha has come, so the evening card comes with the page. */
export async function prefetchClosePreview(queryClient: QueryClient) {
  const today = await queryClient.ensureQueryData({
    queryKey: closeKeys.today,
    queryFn: () => closeService.today(),
  })
  const isha = today.prayers.find(({ name }) => name === 'isha')
  if (isha && Date.parse(today.serverNow) >= Date.parse(isha.at)) {
    await queryClient.ensureQueryData(closePreviewOptions(today.date))
  }
}
