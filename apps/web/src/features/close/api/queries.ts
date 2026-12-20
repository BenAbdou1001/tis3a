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
