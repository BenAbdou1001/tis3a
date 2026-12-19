import type {
  ApiResponse,
  AreaDto,
  DayDto,
  MeDto,
  PlanCreateRequest,
  PlanDto,
  PlanRebalanceRequest,
  TaskDto,
  TaskListQuery,
} from '@tis3a/contracts'
import { apiClient } from '@/shared/lib/api-client'

export const plansService = {
  get: (weekStart: string) =>
    apiClient
      .get<ApiResponse<PlanDto | null>>(`/v1/plans/get/${weekStart}`)
      .then((res) => res.data.data),
  create: (body: PlanCreateRequest) =>
    apiClient
      .post<ApiResponse<PlanDto>>('/v1/plans/create', body)
      .then((res) => res.data.data),
  rebalance: (weekStart: string, body: PlanRebalanceRequest) =>
    apiClient
      .post<ApiResponse<PlanDto>>(`/v1/plans/rebalance/${weekStart}`, body)
      .then((res) => res.data.data),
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
  days: (from: string, to: string) =>
    apiClient
      .get<ApiResponse<DayDto[]>>('/v1/days/range', { params: { from, to } })
      .then((res) => res.data.data),
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
}
