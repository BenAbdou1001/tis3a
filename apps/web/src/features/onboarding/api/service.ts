import type {
  ApiResponse,
  CalcMethod,
  LocationPlaceDto,
  LocationPreviewDto,
  MeDto,
  MeSettingsUpdateRequest,
  PlanDto,
  MeSettingsUpdateResponse,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'
import type { Coordinates } from '../types'

export const onboardingService = {
  search: (q: string) =>
    apiClient
      .get<ApiResponse<LocationPlaceDto[]>>('/v1/locations/search', {
        params: { q },
      })
      .then((res) => res.data.data),
  reverse: ({ lat, lng }: Coordinates) =>
    apiClient
      .get<ApiResponse<LocationPlaceDto>>('/v1/locations/reverse', {
        params: { lat, lng },
      })
      .then((res) => res.data.data),
  preview: ({ lat, lng }: Coordinates, timezone: string, method: CalcMethod) =>
    apiClient
      .get<ApiResponse<LocationPreviewDto>>('/v1/locations/preview', {
        params: { lat, lng, timezone, method },
      })
      .then((res) => res.data.data),
  saveSettings: (body: MeSettingsUpdateRequest) =>
    apiClient
      .put<ApiResponse<MeSettingsUpdateResponse>>('/v1/me/settings', body)
      .then((res) => res.data.data),
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  plan: (weekStart: string) =>
    apiClient
      .get<ApiResponse<PlanDto | null>>(`/v1/plans/get/${weekStart}`)
      .then((res) => res.data.data),
  complete: () =>
    apiClient
      .post<ApiResponse<MeDto>>('/v1/me/onboarding/complete')
      .then((res) => res.data.data),
}
