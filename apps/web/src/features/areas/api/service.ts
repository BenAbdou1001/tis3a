import type {
  ApiResponse,
  AreaCreateRequest,
  AreaDto,
  AreaUpdateRequest,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const areasService = {
  list: () =>
    apiClient
      .get<ApiResponse<AreaDto[]>>('/v1/areas/list')
      .then((res) => res.data.data),
  create: (body: AreaCreateRequest) =>
    apiClient
      .post<ApiResponse<AreaDto>>('/v1/areas/create', body)
      .then((res) => res.data.data),
  update: (id: string, body: AreaUpdateRequest) =>
    apiClient
      .put<ApiResponse<AreaDto>>(`/v1/areas/update/${id}`, body)
      .then((res) => res.data.data),
  archive: (id: string) =>
    apiClient.post(`/v1/areas/archive/${id}`).then(() => undefined),
}
