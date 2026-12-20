import type {
  ApiResponse,
  AreaDto,
  MeDto,
  PlanDto,
  TaskDto,
  TimerDto,
  TimerRestoreRequest,
  TimerStartRequest,
  TimerStopResponse,
  TodayDto,
} from '@tis3a/contracts'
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
  me: () =>
    apiClient.get<ApiResponse<MeDto>>('/v1/me').then((res) => res.data.data),
  plan: (weekStart: string) =>
    apiClient
      .get<ApiResponse<PlanDto | null>>(`/v1/plans/get/${weekStart}`)
      .then((res) => res.data.data),
  tasks: () =>
    apiClient
      .get<ApiResponse<TaskDto[]>>('/v1/tasks/list')
      .then((res) => res.data.data),
  startTimer: (body: TimerStartRequest) =>
    apiClient
      .post<ApiResponse<TimerDto>>('/v1/sessions/timer/start', body)
      .then((res) => res.data.data),
  pauseTimer: () =>
    apiClient
      .post<ApiResponse<TimerDto>>('/v1/sessions/timer/pause')
      .then((res) => res.data.data),
  resumeTimer: () =>
    apiClient
      .post<ApiResponse<TimerDto>>('/v1/sessions/timer/resume')
      .then((res) => res.data.data),
  stopTimer: () =>
    apiClient
      .post<ApiResponse<TimerStopResponse>>('/v1/sessions/timer/stop')
      .then((res) => res.data.data),
  restoreTimer: (body: TimerRestoreRequest) =>
    apiClient
      .post<ApiResponse<TimerDto>>('/v1/sessions/timer/restore', body)
      .then((res) => res.data.data),
}
