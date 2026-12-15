import type {
  ApiResponse,
  BlockSettingDto,
  BlockSettingsUpdateRequest,
  DayDto,
  LocationPlaceDto,
  MeDto,
  MeSettingsUpdateRequest,
  MeSettingsUpdateResponse,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const settingsService = {
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  saveSettings: (body: MeSettingsUpdateRequest) =>
    apiClient
      .put<ApiResponse<MeSettingsUpdateResponse>>('/v1/me/settings', body)
      .then((res) => res.data.data),
  day: (date: string) =>
    apiClient
      .get<ApiResponse<DayDto>>(`/v1/days/get/${date}`)
      .then((res) => res.data.data),
  blocks: () =>
    apiClient
      .get<ApiResponse<BlockSettingDto[]>>('/v1/blocks/settings')
      .then((res) => res.data.data),
  saveBlocks: (body: BlockSettingsUpdateRequest) =>
    apiClient
      .put<ApiResponse<BlockSettingDto[]>>('/v1/blocks/settings', body)
      .then((res) => res.data.data),
  search: (q: string) =>
    apiClient
      .get<ApiResponse<LocationPlaceDto[]>>('/v1/locations/search', {
        params: { q },
      })
      .then((res) => res.data.data),
}
