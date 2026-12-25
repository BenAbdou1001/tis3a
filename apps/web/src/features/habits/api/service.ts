import type {
  ApiResponse,
  HabitCheckQuery,
  HabitCreateRequest,
  HabitDto,
  HabitHistoryDayDto,
  HabitUpdateRequest,
  TodayDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const habitsService = {
  list: () =>
    apiClient
      .get<ApiResponse<HabitDto[]>>('/v1/habits/list')
      .then((res) => res.data.data),
  create: (body: HabitCreateRequest) =>
    apiClient
      .post<ApiResponse<HabitDto>>('/v1/habits/create', body)
      .then((res) => res.data.data),
  update: (id: string, body: HabitUpdateRequest) =>
    apiClient
      .put<ApiResponse<HabitDto>>(`/v1/habits/update/${id}`, body)
      .then((res) => res.data.data),
  remove: (id: string) =>
    apiClient.delete(`/v1/habits/delete/${id}`).then(() => undefined),
  history: (id: string) =>
    apiClient
      .get<ApiResponse<HabitHistoryDayDto[]>>(`/v1/habits/history/${id}`)
      .then((res) => res.data.data),
  check: (id: string, params?: HabitCheckQuery) =>
    apiClient
      .post<ApiResponse<HabitDto>>(`/v1/habits/check/${id}`, undefined, {
        params,
      })
      .then((res) => res.data.data),
  uncheck: (id: string, params?: HabitCheckQuery) =>
    apiClient
      .delete<ApiResponse<HabitDto>>(`/v1/habits/check/${id}`, { params })
      .then((res) => res.data.data),
  today: () =>
    apiClient
      .get<ApiResponse<TodayDto>>('/v1/today')
      .then((res) => res.data.data),
}
