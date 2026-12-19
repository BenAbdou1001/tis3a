import type {
  AreaDto,
  BlockSettingDto,
  Block,
  DayDto,
  HabitDto,
  MeDto,
  TaskDto,
  WeekDto,
} from '@tis3a/contracts'
import { addDays, currentWeekStart } from '@/shared/lib/week'
import type {
  FocusBand,
  WeekArea,
  WeekSession,
  WeekHabit,
  WeekPlan,
  WeekTask,
  WeekView,
} from '../types'

export const toWeekTask = (dto: TaskDto): WeekTask => ({
  id: dto.id,
  title: dto.title,
  notes: dto.notes ?? '',
  areaId: dto.areaId,
  subCategoryId: dto.subCategoryId,
  thisWeek: dto.thisWeek,
  isGoal: dto.isGoal,
  done: dto.doneAt !== null,
  state: dto.state,
})

const toPlan = (
  plan: NonNullable<WeekDto['plan']>,
  areaOf: (id: string) => AreaDto | undefined,
): WeekPlan => {
  const goalAreaIds = new Set(plan.goalTasks.map((task) => task.areaId))
  // Plan order first, then any other area holding a goal task.
  const ordered = [
    ...plan.points.map((entry) => entry.areaId),
    ...goalAreaIds,
  ].filter((id, index, all) => all.indexOf(id) === index)
  return {
    goal: plan.goalText,
    goalDone: plan.goalTasks.filter((task) => task.doneAt !== null).length,
    goalTotal: plan.goalTasks.length,
    areaIds: plan.points.map((entry) => entry.areaId),
    goalAreas: ordered.flatMap((id) => {
      const name = areaOf(id)?.name
      return goalAreaIds.has(id) && name ? [name] : []
    }),
    rebalances: plan.rebalances.map((entry) => ({
      effectiveDate: entry.effectiveDate,
      appliedAt: entry.appliedAt,
      changes: [
        ...new Set([...Object.keys(entry.before), ...Object.keys(entry.after)]),
      ]
        .map((areaId) => ({
          areaId,
          name: areaOf(areaId)?.name ?? '',
          before: entry.before[areaId] ?? 0,
          after: entry.after[areaId] ?? 0,
        }))
        .filter((change) => change.before !== change.after),
    })),
  }
}

/** The week joined with the area list for names and swatches; an area missing from the list (archived) is left out. */
export const toWeekView = (
  dto: WeekDto,
  areas: readonly AreaDto[],
): WeekView => {
  const areaOf = (id: string) => areas.find((area) => area.id === id)
  return {
    weekStart: dto.weekStart,
    isCurrent: dto.isCurrent,
    isPast: dto.isPast,
    plan: dto.plan ? toPlan(dto.plan, areaOf) : null,
    targetMinutes: dto.targetMinutes,
    loggedMinutes: dto.loggedMinutes,
    sessionsCount: dto.sessionsCount,
    activeDays: dto.activeDays,
    elapsedDays: dto.elapsedDays,
    areas: dto.areas.flatMap((entry): WeekArea[] => {
      const area = areaOf(entry.areaId)
      return area
        ? [
            {
              id: area.id,
              name: area.name,
              swatch: area.swatch,
              points: entry.points,
              plannedMinutes: entry.plannedMinutes,
              loggedMinutes: entry.loggedMinutes,
              expanded: entry.expanded,
              tasks: entry.tasks.map(toWeekTask),
            },
          ]
        : []
    }),
    sessions: dto.days.flatMap((day) =>
      day.sessions.map((session) => ({
        block: session.block,
        minutes: session.minutes,
      })),
    ),
    days: dto.days.map((day) => ({
      date: day.date,
      prayers: day.prayers.map((prayer) => ({
        name: prayer.name,
        minute: toMinute(prayer.time),
      })),
      sessions: day.sessions.map((session): WeekSession => ({
        id: session.id,
        areaId: session.areaId,
        areaName: session.areaName,
        taskTitle: session.taskTitle,
        date: session.date,
        start: session.startMinute,
        end: session.startMinute + session.minutes,
        minutes: session.minutes,
        block: session.block,
        swatch: areaOf(session.areaId)?.swatch,
      })),
    })),
    gridRange: {
      start: dto.gridRange.startMinute,
      end: dto.gridRange.endMinute,
    },
  }
}

/** Local `HH:MM` (`24:00` for the end of the day) as minutes since midnight. */
const toMinute = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** Each day's focus blocks (blocks that exist), by date. */
export const toFocusBands = (
  days: readonly DayDto[],
): Record<string, FocusBand[]> =>
  Object.fromEntries(
    days.map((day) => [
      day.date,
      day.blocks
        .filter((block) => block.exists && block.type === 'focus')
        .map((block) => ({
          block: block.name,
          start: toMinute(block.start),
          end: toMinute(block.end),
        })),
    ]),
  )

export const toWeekHabit = (dto: HabitDto): WeekHabit => ({
  id: dto.id,
  name: dto.name,
  swatch: dto.swatch,
  days: dto.week,
})

export const toFocusBlocks = (dtos: readonly BlockSettingDto[]): Block[] =>
  dtos.filter((dto) => dto.type === 'focus').map((dto) => dto.block)

/**
 * The first day of the week `week` falls in (a hand-edited `?week=` may name any day), else of this week at the user's
 * place (the browser's zone before a location is saved).
 * shortcut: reads the device clock, not the server's; a wrong clock near midnight opens the neighbouring week.
 */
export const toWeekStart = (
  me: MeDto,
  week: string | undefined,
  now: Date = new Date(),
): string => {
  if (week === undefined) {
    return currentWeekStart(
      me.settings.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      me.settings.weekStartDow,
      now,
    )
  }
  // Days since the week start; getUTCDay counts from Sunday, the API from Monday.
  const weekday = (new Date(`${week}T00:00:00Z`).getUTCDay() + 6) % 7
  return addDays(week, -((weekday - me.settings.weekStartDow + 7) % 7))
}
