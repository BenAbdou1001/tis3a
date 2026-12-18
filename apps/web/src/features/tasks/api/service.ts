import type {
  ApiResponse,
  AreaDto,
  TaskCreateRequest,
  TaskDto,
  TaskUpdateRequest,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const tasksService = {
  areas: () =>
    apiClient
      .get<ApiResponse<AreaDto[]>>('/v1/areas/list')
      .then((res) => res.data.data),
  create: (body: TaskCreateRequest) =>
    apiClient
      .post<ApiResponse<TaskDto>>('/v1/tasks/create', body)
      .then((res) => res.data.data),
  update: (id: string, body: TaskUpdateRequest) =>
    apiClient
      .put<ApiResponse<TaskDto>>(`/v1/tasks/update/${id}`, body)
      .then((res) => res.data.data),
  remove: (id: string) =>
    apiClient.delete(`/v1/tasks/delete/${id}`).then(() => undefined),
}
