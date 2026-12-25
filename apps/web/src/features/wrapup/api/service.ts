import type {
  ApiResponse,
  AreaDto,
  MeDto,
  PlanDto,
  ReviewCompleteRequest,
  ReviewDto,
  ShareDto,
  ShareRequest,
  TodayDto,
  WeekRecapDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const wrapupService = {
  recap: (weekStart: string) =>
    apiClient
      .get<ApiResponse<WeekRecapDto>>(`/v1/weeks/recap/${weekStart}`)
      .then((res) => res.data.data),
  share: (weekStart: string, body: ShareRequest) =>
    apiClient
      .post<ApiResponse<ShareDto>>(`/v1/weeks/share/${weekStart}`, body)
      .then((res) => res.data.data),
  /** The PNG behind a signed link: an absolute URL on the API origin. */
  image: (url: string) =>
    apiClient.get<Blob>(url, { responseType: 'blob' }).then((res) => res.data),
  areas: () =>
    apiClient
      .get<ApiResponse<AreaDto[]>>('/v1/areas/list')
      .then((res) => res.data.data),
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  today: () =>
    apiClient
      .get<ApiResponse<TodayDto>>('/v1/today')
      .then((res) => res.data.data),
  plan: (weekStart: string) =>
    apiClient
      .get<ApiResponse<PlanDto | null>>(`/v1/plans/get/${weekStart}`)
      .then((res) => res.data.data),
  complete: (weekStart: string, body: ReviewCompleteRequest) =>
    apiClient
      .post<ApiResponse<ReviewDto>>(`/v1/reviews/complete/${weekStart}`, body)
      .then((res) => res.data.data),
}
