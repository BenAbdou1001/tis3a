import type {
  ApiResponse,
  CloseCreateRequest,
  CloseDto,
  ClosePreviewDto,
  ShareDto,
  ShareRequest,
  TodayDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const closeService = {
  today: () =>
    apiClient
      .get<ApiResponse<TodayDto>>('/v1/today')
      .then((res) => res.data.data),
  preview: (date: string) =>
    apiClient
      .get<ApiResponse<ClosePreviewDto>>(`/v1/closes/preview/${date}`)
      .then((res) => res.data.data),
  create: (body: CloseCreateRequest) =>
    apiClient
      .post<ApiResponse<CloseDto>>('/v1/closes/create', body)
      .then((res) => res.data.data),
  undo: (id: string) =>
    apiClient.post(`/v1/closes/undo/${id}`).then(() => undefined),
  share: (id: string, body: ShareRequest) =>
    apiClient
      .post<ApiResponse<ShareDto>>(`/v1/closes/share/${id}`, body)
      .then((res) => res.data.data),
  /** The PNG behind a signed link (an absolute URL on the API origin). */
  image: (url: string) =>
    apiClient.get<Blob>(url, { responseType: 'blob' }).then((res) => res.data),
}
