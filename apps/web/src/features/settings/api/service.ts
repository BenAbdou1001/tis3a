import type {
  AccountDeleteRequest,
  AccountExportFormat,
  ApiResponse,
  BlockSettingDto,
  BlockSettingsUpdateRequest,
  DayDto,
  LocationPlaceDto,
  MeAvatarUpdateRequest,
  MeDto,
  MeSettingsUpdateRequest,
  MeSettingsUpdateResponse,
  MeUpdateRequest,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const settingsService = {
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  updateMe: (body: MeUpdateRequest) =>
    apiClient
      .patch<ApiResponse<MeDto>>('/v1/me', body)
      .then((res) => res.data.data),
  saveAvatar: (body: MeAvatarUpdateRequest) =>
    apiClient
      .put<ApiResponse<MeDto>>('/v1/me/avatar', body)
      .then((res) => res.data.data),
  removeAvatar: () =>
    apiClient
      .delete<ApiResponse<MeDto>>('/v1/me/avatar')
      .then((res) => res.data.data),
  exportData: (format: AccountExportFormat) =>
    apiClient
      .get<Blob>('/v1/account/export', {
        params: { format },
        responseType: 'blob',
      })
      .then((res) => res.data),
  startFresh: (body: AccountDeleteRequest) =>
    apiClient.post('/v1/account/start-fresh', body).then(() => undefined),
  deleteAccount: (body: AccountDeleteRequest) =>
    apiClient.post('/v1/account/delete', body).then(() => undefined),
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
