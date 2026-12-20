import type {
  ApiResponse,
  AreaDto,
  BlockSettingDto,
  DayDto,
  HabitDto,
  MeDto,
  TaskDto,
  TaskUpdateRequest,
  WeekDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const weekService = {
  get: (weekStart: string) =>
    apiClient
      .get<ApiResponse<WeekDto>>(`/v1/weeks/get/${weekStart}`)
      .then((res) => res.data.data),
  areas: () =>
    apiClient
      .get<ApiResponse<AreaDto[]>>('/v1/areas/list')
      .then((res) => res.data.data),
  habits: () =>
    apiClient
      .get<ApiResponse<HabitDto[]>>('/v1/habits/list')
      .then((res) => res.data.data),
  blocks: () =>
    apiClient
      .get<ApiResponse<BlockSettingDto[]>>('/v1/blocks/settings')
      .then((res) => res.data.data),
  days: (from: string, to: string) =>
    apiClient
      .get<ApiResponse<DayDto[]>>('/v1/days/range', { params: { from, to } })
      .then((res) => res.data.data),
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  updateTask: (id: string, body: TaskUpdateRequest) =>
    apiClient
      .put<ApiResponse<TaskDto>>(`/v1/tasks/update/${id}`, body)
      .then((res) => res.data.data),
}
