import type {
  ApiResponse,
  MeDto,
  NoteCreateRequest,
  NoteDto,
  NoteToTaskRequest,
  NoteUpdateRequest,
  TaskDto,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const notesService = {
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  list: () =>
    apiClient
      .get<ApiResponse<NoteDto[]>>('/v1/notes/list')
      .then((res) => res.data.data),
  create: (body: NoteCreateRequest) =>
    apiClient
      .post<ApiResponse<NoteDto>>('/v1/notes/create', body)
      .then((res) => res.data.data),
  update: (id: string, body: NoteUpdateRequest) =>
    apiClient
      .put<ApiResponse<NoteDto>>(`/v1/notes/update/${id}`, body)
      .then((res) => res.data.data),
  remove: (id: string) =>
    apiClient.delete(`/v1/notes/delete/${id}`).then(() => undefined),
  toTask: (id: string, body: NoteToTaskRequest) =>
    apiClient
      .post<ApiResponse<TaskDto>>(`/v1/notes/to-task/${id}`, body)
      .then((res) => res.data.data),
}
