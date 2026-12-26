import type {
  ApiResponse,
  AreaCreateRequest,
  AreaDto,
  Block,
  DaypartsDto,
  DaypartsUpdateRequest,
  MeDto,
  PlanDto,
  TaskCreateRequest,
  TaskDto,
  TimerDto,
  TimerRestoreRequest,
  TimerStartRequest,
  TimerStopResponse,
  TimerTaskRequest,
  TodayDto,
  WeekRecapDto,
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
  recap: (weekStart: string) =>
    apiClient
      .get<ApiResponse<WeekRecapDto>>(`/v1/weeks/recap/${weekStart}`)
      .then((res) => res.data.data),
  tasks: () =>
    apiClient
      .get<ApiResponse<TaskDto[]>>('/v1/tasks/list')
      .then((res) => res.data.data),
  createArea: (body: AreaCreateRequest) =>
    apiClient
      .post<ApiResponse<AreaDto>>('/v1/areas/create', body)
      .then((res) => res.data.data),
  createTask: (body: TaskCreateRequest) =>
    apiClient
      .post<ApiResponse<TaskDto>>('/v1/tasks/create', body)
      .then((res) => res.data.data),
  setTimerTask: (body: TimerTaskRequest) =>
    apiClient
      .put<ApiResponse<TimerDto>>('/v1/sessions/timer/task', body)
      .then((res) => res.data.data),
  divide: (block: Block, body: DaypartsUpdateRequest) =>
    apiClient
      .put<ApiResponse<DaypartsDto>>(`/v1/dayparts/update/${block}`, body)
      .then((res) => res.data.data),
  undivide: (block: Block, date?: string) =>
    apiClient.delete<void>(`/v1/dayparts/delete/${block}`, {
      params: { date },
    }),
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
