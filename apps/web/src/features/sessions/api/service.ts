import type {
  ApiResponse,
  AreaDto,
  DayDto,
  MeDto,
  SessionCreateRequest,
  SessionDto,
  SessionListQuery,
  TaskDto,
  TaskListQuery,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const sessionsService = {
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  areas: () =>
    apiClient
      .get<ApiResponse<AreaDto[]>>('/v1/areas/list')
      .then((res) => res.data.data),
  openTasks: () =>
    apiClient
      .get<ApiResponse<TaskDto[]>>('/v1/tasks/list', {
        params: { open: true } satisfies TaskListQuery,
      })
      .then((res) => res.data.data),
  day: (date: string) =>
    apiClient
      .get<ApiResponse<DayDto>>(`/v1/days/get/${date}`)
      .then((res) => res.data.data),
  list: (query: SessionListQuery) =>
    apiClient
      .get<ApiResponse<SessionDto[]>>('/v1/sessions/list', { params: query })
      .then((res) => res.data.data),
  create: (body: SessionCreateRequest) =>
    apiClient
      .post<ApiResponse<SessionDto>>('/v1/sessions/create', body)
      .then((res) => res.data.data),
  remove: (id: string) =>
    apiClient.delete(`/v1/sessions/delete/${id}`).then(() => undefined),
  restore: (id: string) =>
    apiClient
      .post<ApiResponse<SessionDto>>(`/v1/sessions/restore/${id}`)
      .then((res) => res.data.data),
}
