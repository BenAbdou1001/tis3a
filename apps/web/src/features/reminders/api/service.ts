import type {
  ApiResponse,
  MeDto,
  PushSubscribeRequest,
  PushUnsubscribeRequest,
  ReminderDueDto,
  ReminderSettingsDto,
  ReminderSettingsUpdateRequest,
  VapidKeyDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const remindersService = {
  settings: () =>
    apiClient
      .get<ApiResponse<ReminderSettingsDto>>('/v1/reminders/settings')
      .then((res) => res.data.data),
  saveSettings: (body: ReminderSettingsUpdateRequest) =>
    apiClient
      .put<ApiResponse<ReminderSettingsDto>>('/v1/reminders/settings', body)
      .then((res) => res.data.data),
  mute: () => apiClient.post('/v1/reminders/mute-today').then(() => undefined),
  unmute: () =>
    apiClient.delete('/v1/reminders/mute-today').then(() => undefined),
  vapidKey: () =>
    apiClient
      .get<ApiResponse<VapidKeyDto>>('/v1/reminders/vapid-key')
      .then((res) => res.data.data.publicKey),
  subscribe: (body: PushSubscribeRequest) =>
    apiClient.post('/v1/reminders/subscriptions', body).then(() => undefined),
  unsubscribe: (body: PushUnsubscribeRequest) =>
    apiClient
      .delete('/v1/reminders/subscriptions', { data: body })
      .then(() => undefined),
  due: () =>
    apiClient
      .get<ApiResponse<ReminderDueDto | null>>('/v1/reminders/due')
      .then((res) => res.data.data),
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
}
