import type { AreaDto, TaskDto, TimerDto, TodayDto } from '@tis3a/contracts'
import type { TodayArea, TodayTask, TodayTimer, TodayView } from '../types'

const MINUTE = 60_000

/** "14:05" → 845; "24:00" → 1440. */
const toMinute = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export const toToday = (dto: TodayDto): TodayView => {
  const prayers = dto.prayers.map((p) => ({
    name: p.name,
    minute: toMinute(p.time),
  }))
  // The DTO carries no zone: an adhan's local time and its instant give the offset to place `serverNow` in the day.
  const anchor = dto.prayers[0]
  const serverMinute = anchor
    ? toMinute(anchor.time) +
      (Date.parse(dto.serverNow) - Date.parse(anchor.at)) / MINUTE
    : 0
  return {
    date: dto.date,
    serverMinute,
    serverNow: Date.parse(dto.serverNow),
    prayers,
    blocks: dto.blocks
      .filter((b) => b.exists)
      .map((b) => ({
        name: b.name,
        start: toMinute(b.start),
        end: toMinute(b.end),
        type: b.type,
        areaId: b.areaId,
      })),
    sessions: dto.sessionsToday.map((s) => ({
      id: s.id,
      areaId: s.areaId,
      areaName: s.areaName,
      taskId: s.taskId,
      taskTitle: s.taskTitle,
      start: s.startMinute,
      minutes: s.minutes,
      block: s.block,
    })),
    plan: dto.plan && {
      goal: dto.plan.goalText,
      goalDone: dto.plan.goalProgress.done,
      goalTotal: dto.plan.goalProgress.total,
      weekMinutes: dto.plan.weekMinutes,
      targetMinutes: dto.plan.targetMinutes,
      todayMinutes: dto.plan.todayMinutes,
      todayByArea: dto.plan.todayByArea,
    },
    timer: dto.timer && toTimer(dto.timer),
    recommendation:
      dto.recommendation &&
      (dto.recommendation.mode === 'arrange'
        ? {
            mode: 'arrange',
            areaId: dto.recommendation.areaId,
            task:
              dto.recommendation.task && toTodayTask(dto.recommendation.task),
            points: dto.recommendation.reason.points,
          }
        : {
            mode: 'own',
            areas: dto.recommendation.areas.map(({ areaId, minutesLeft }) => ({
              areaId,
              minutesLeft,
            })),
          }),
    habits: dto.habits.map((h) => ({
      id: h.id,
      name: h.name,
      swatch: h.swatch,
      block: h.window.block,
      minutes: h.minutes,
      start: toMinute(h.window.start),
      end: toMinute(h.window.end),
      status: h.status,
    })),
  }
}

export const toTimer = (dto: TimerDto): TodayTimer => ({
  areaId: dto.areaId,
  taskId: dto.taskId,
  block: dto.block,
  startedAt: Date.parse(dto.startedAt),
  targetMinutes: dto.targetMinutes,
  pausedAt: dto.pausedAt === null ? null : Date.parse(dto.pausedAt),
  pausedSeconds: dto.pausedSeconds,
  oneOff: dto.oneOff,
  serverNow: Date.parse(dto.serverNow),
})

export const toTodayTask = (dto: TaskDto): TodayTask => ({
  id: dto.id,
  title: dto.title,
  notes: dto.notes ?? '',
  areaId: dto.areaId,
  subCategoryId: dto.subCategoryId,
  thisWeek: dto.thisWeek,
  isGoal: dto.isGoal,
  done: dto.doneAt !== null,
})

export const toTodayArea = (dto: AreaDto): TodayArea => ({
  id: dto.id,
  name: dto.name,
  swatch: dto.swatch,
})

/** The ids of the goal tasks: Today counts the ones worked on today. */
export const toGoalTaskIds = (dtos: TaskDto[]): string[] =>
  dtos.filter((task) => task.isGoal).map((task) => task.id)
