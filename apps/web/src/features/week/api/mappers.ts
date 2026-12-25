import type { AreaDto, MeDto, TaskDto, WeekDto } from '@tis3a/contracts'
import { localDateIn } from '@/shared/lib/date'
import { currentWeekStart, minuteIn, weekOf } from '@/shared/lib/week'
import type {
  WeekArea,
  WeekClock,
  WeekSession,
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
): WeekPlan => ({
  goal: plan.goalText,
  status: plan.status,
  goalTasks: plan.goalTasks.map(toWeekTask),
  rebalances: plan.rebalances.map((entry) => ({
    effectiveDate: entry.effectiveDate,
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
})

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
              tasks: entry.tasks.map(toWeekTask),
            },
          ]
        : []
    }),
    allAreas: areas.map(({ id, name, swatch }) => ({ id, name, swatch })),
    days: dto.days.map((day) => ({
      date: day.date,
      prayers: day.prayers.map((prayer) => ({
        name: prayer.name,
        minute: toMinute(prayer.time),
      })),
      blocks: day.blocks
        .filter((block) => block.exists)
        .map((block) => ({
          name: block.name,
          start: toMinute(block.start),
          end: toMinute(block.end),
          type: block.type,
          areaId: block.areaId,
          plannedMinutes: block.plannedMinutes,
          division: block.division && {
            start: toMinute(block.division.start),
            parts: block.division.parts,
          },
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
  }
}

/** Local `HH:MM` (`24:00` for the end of the day) as minutes since midnight. */
const toMinute = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** The local day and minute at the user's place (the browser's zone before a location is saved). */
export const toWeekClock = (timezone: string | null, now: Date): WeekClock => {
  const zone = timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  return { today: localDateIn(zone, now), minute: minuteIn(zone, now) }
}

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
      me.settings,
      now,
    )
  }
  return weekOf(week, me.settings).start
}
