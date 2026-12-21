import type {
  AreaDto,
  DayDto,
  MeDto,
  SessionCreateRequest,
  SessionDto,
  SessionOverlapMetadata,
  TaskDto,
  TimerDto,
} from '@tis3a/contracts'
import { ApiError } from '@/shared/types'
import { localDateIn } from '@/shared/lib/date'
import { minuteIn, weekOf } from '@/shared/lib/week'
import type {
  LogArea,
  LogDay,
  LogTask,
  LogWeek,
  Session,
  Span,
  Timer,
} from '../types'

export const toLogArea = (dto: AreaDto): LogArea => ({
  id: dto.id,
  name: dto.name,
  swatch: dto.swatch,
})

export const toLogTask = (dto: TaskDto): LogTask => ({
  id: dto.id,
  title: dto.title,
  areaId: dto.areaId,
  thisWeek: dto.thisWeek,
  isGoal: dto.isGoal,
})

export const toSession = (dto: SessionDto): Session => ({
  id: dto.id,
  areaId: dto.areaId,
  areaName: dto.areaName,
  taskTitle: dto.taskTitle,
  date: dto.date,
  start: dto.startMinute,
  end: dto.startMinute + dto.minutes,
  minutes: dto.minutes,
  block: dto.block,
})

/**
 * Today, the week and now at the user's place (the browser's zone before a location is saved).
 * shortcut: reads the device clock, not `serverNow`; the server still refuses a log ending in the future.
 */
export const toLogWeek = (me: MeDto, now: Date = new Date()): LogWeek => {
  const timezone =
    me.settings.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const today = localDateIn(timezone, now)
  const week = weekOf(today, me.settings)
  return {
    today,
    weekStart: week.start,
    weekEnd: week.end,
    now: minuteIn(timezone, now),
  }
}

export const toCreateRequest = (log: {
  areaId: string
  taskId: string
  date: string
  start: number
  end: number
}): SessionCreateRequest => ({
  areaId: log.areaId,
  ...(log.taskId ? { taskId: log.taskId } : {}),
  date: log.date,
  startMinute: log.start,
  minutes: log.end - log.start,
})

// "HH:MM" of the days API; the last block ends at "24:00" (1440).
const minuteOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export const toLogDay = (dto: DayDto): LogDay => ({
  blocks: dto.blocks
    .filter((block) => block.exists)
    .map((block) => ({
      name: block.name,
      start: minuteOf(block.start),
      end: minuteOf(block.end),
    })),
  prayers: dto.prayers.map((prayer) => ({
    name: prayer.name,
    minute: minuteOf(prayer.time),
  })),
})

/** The session in the way when the server refused a log with 422 `sessions.overlap`, else `null`. */
export const toOverlapSpan = (
  error: unknown,
): (Span & { date: string }) | null => {
  if (
    !(error instanceof ApiError) ||
    error.module !== 'sessions' ||
    error.statusCodeKey !== 'overlap'
  ) {
    return null
  }
  const session = (
    error.metadata as Partial<SessionOverlapMetadata> | undefined
  )?.session
  return session
    ? {
        date: session.date,
        start: session.startMinute,
        end: session.startMinute + session.minutes,
      }
    : null
}

/** The running timer, instants in ms (the shared timer arithmetic reads it). */
export const toTimer = (dto: TimerDto): Timer => ({
  areaId: dto.areaId,
  startedAt: Date.parse(dto.startedAt),
  targetMinutes: dto.targetMinutes,
  pausedAt: dto.pausedAt === null ? null : Date.parse(dto.pausedAt),
  pausedSeconds: dto.pausedSeconds,
  serverNow: Date.parse(dto.serverNow),
})
