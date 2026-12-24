import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query'
import type { LogArea, LogTask, LogWeek, Session } from '../types'
import { sessionsKeys } from './keys'
import {
  toLogArea,
  toLogDay,
  toLogTask,
  toLogWeek,
  toSession,
  toTimer,
} from './mappers'
import { sessionsService } from './service'

const ME_STALE_MS = 5 * 60_000

export const logMeOptions = () =>
  queryOptions({
    queryKey: sessionsKeys.me,
    queryFn: () => sessionsService.me(),
    staleTime: ME_STALE_MS,
  })

export const logAreasOptions = () =>
  queryOptions({
    queryKey: sessionsKeys.areas,
    queryFn: () => sessionsService.areas(),
    select: (dtos) => dtos.map(toLogArea),
  })

export const logOpenTasksOptions = () =>
  queryOptions({
    queryKey: sessionsKeys.openTasks,
    queryFn: () => sessionsService.openTasks(),
    select: (dtos) => dtos.map(toLogTask),
  })

export const logDayOptions = (date: string) =>
  queryOptions({
    queryKey: sessionsKeys.day(date),
    queryFn: () => sessionsService.day(date),
    select: toLogDay,
  })

export const sessionsListOptions = (from: string, to: string) =>
  queryOptions({
    queryKey: sessionsKeys.list(from, to),
    queryFn: () => sessionsService.list({ from, to }),
    select: (dtos) => dtos.map(toSession),
  })

/** The week at the user's place, then its sessions so far. */
export function useWeekSessions() {
  const me = useQuery(logMeOptions())
  const week = me.data ? toLogWeek(me.data) : undefined
  const sessions = useQuery(
    week
      ? sessionsListOptions(week.weekStart, week.today)
      : { ...sessionsListOptions('', ''), queryFn: skipToken },
  )
  return { me, week, sessions }
}

export interface LogWorkData {
  week: LogWeek
  areas: LogArea[]
  tasks: LogTask[]
  sessions: Session[]
}

/** Everything the log form reads, in one state: `data` once all have loaded, else the first error or pending. */
export function useLogWorkData() {
  const { me, week, sessions } = useWeekSessions()
  const areas = useQuery(logAreasOptions())
  const tasks = useQuery(logOpenTasksOptions())
  const all = [me, areas, tasks, sessions]
  const error = all.find((query) => query.error)?.error ?? null
  const retry = () => {
    for (const query of all) {
      if (query.error) {
        void query.refetch()
      }
    }
  }
  const data: LogWorkData | undefined =
    week && areas.data && tasks.data && sessions.data
      ? { week, areas: areas.data, tasks: tasks.data, sessions: sessions.data }
      : undefined
  return { data, error, retry }
}

/** The running timer (`null` without one): the top bar reads it on every page; refetched when the tab comes back. */
export const timerOptions = () =>
  queryOptions({
    queryKey: sessionsKeys.timer,
    queryFn: () => sessionsService.timer(),
    select: (dto) => dto && toTimer(dto),
    refetchOnWindowFocus: true,
  })

/** For the route loaders: the running timer with the area it names, so the top bar comes with the page. */
export async function prefetchTimer(queryClient: QueryClient) {
  if (await queryClient.ensureQueryData(timerOptions())) {
    await queryClient.ensureQueryData(logAreasOptions())
  }
}
