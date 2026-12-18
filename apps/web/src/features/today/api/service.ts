import type { ApiResponse, AreaDto, TaskDto, TodayDto } from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const todayService = {
  get: () =>
    apiClient
      .get<ApiResponse<TodayDto>>('/v1/today')
      .then((res) => res.data.data),
  areas: () =>
    apiClient
      .get<ApiResponse<AreaDto[]>>('/v1/areas/list')
      .then((res) => res.data.data),
  tasks: () =>
    apiClient
      .get<ApiResponse<TaskDto[]>>('/v1/tasks/list')
      .then((res) => res.data.data),
}
