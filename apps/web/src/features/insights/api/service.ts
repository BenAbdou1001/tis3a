import type {
  ApiResponse,
  AreaDto,
  HabitDto,
  InsightsDto,
  MeDto,
  TodayDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'
import type { InsightsRange } from '../types'

export const insightsService = {
  get: ({ from, to }: InsightsRange) =>
    apiClient
      .get<ApiResponse<InsightsDto>>('/v1/insights/get', {
        params: { from, to },
      })
      .then((res) => res.data.data),
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  today: () =>
    apiClient
      .get<ApiResponse<TodayDto>>('/v1/today')
      .then((res) => res.data.data),
  areas: () =>
    apiClient
      .get<ApiResponse<AreaDto[]>>('/v1/areas/list')
      .then((res) => res.data.data),
  habits: () =>
    apiClient
      .get<ApiResponse<HabitDto[]>>('/v1/habits/list')
      .then((res) => res.data.data),
}
