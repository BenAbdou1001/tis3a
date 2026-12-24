import type {
  ApiResponse,
  AreaDto,
  MeDto,
  PlanDto,
  TaskCreateRequest,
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
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  plan: (weekStart: string) =>
    apiClient
      .get<ApiResponse<PlanDto | null>>(`/v1/plans/get/${weekStart}`)
      .then((res) => res.data.data),
  createTask: (body: TaskCreateRequest) =>
    apiClient
      .post<ApiResponse<TaskDto>>('/v1/tasks/create', body)
      .then((res) => res.data.data),
  updateTask: (id: string, body: TaskUpdateRequest) =>
    apiClient
      .put<ApiResponse<TaskDto>>(`/v1/tasks/update/${id}`, body)
      .then((res) => res.data.data),
}
