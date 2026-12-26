import type {
  AreaDto,
  MeDto,
  PlanDto,
  TodayDto,
  WeekRecapDto,
} from '@tis3a/contracts'
import { adjacentWeek, weekOf, wrapUpWeekStart } from '@/shared/lib/week'
import type { Recap, WrapUpWeek } from '../types'

/** This week's and last week's starts, from the server's local date (never the device clock). */
export const weeksOf = (me: MeDto, today: TodayDto) => {
  const thisWeek = weekOf(today.date, me.settings).start
  return {
    thisWeek,
    lastWeek: adjacentWeek(thisWeek, me.settings, -1).start,
  }
}

/** The week to wrap up: last week while its plan is still open, else this week (done once its plan is wrapped). */
export const toWrapUpWeek = (
  me: MeDto,
  today: TodayDto,
  lastPlan: PlanDto | null,
  thisPlan: PlanDto | null,
): WrapUpWeek => {
  const weekStart = wrapUpWeekStart(
    today.date,
    me.settings,
    lastPlan?.status === 'active',
  )
  const next = adjacentWeek(weekStart, me.settings, 1)
  const late = weekStart !== weeksOf(me, today).thisWeek
  return {
    weekStart,
    nextWeekStart: next.start,
    nextWeekEnd: next.end,
    userId: me.id,
    late,
    done: !late && thisPlan?.status === 'wrapped',
  }
}

/** Joins the recap with the area list for names and dots; an area missing from the list keeps its id as name. */
export const toRecap = (
  dto: WeekRecapDto,
  areas: readonly AreaDto[],
): Recap => {
  const area = (id: string) => {
    const found = areas.find((a) => a.id === id)
    return { id, name: found?.name ?? id, swatch: found?.swatch ?? 'slate' }
  }
  const sum = (minutes: number[]) => minutes.reduce((a, b) => a + b, 0)
  return {
    weekStart: dto.weekStart,
    goal: {
      text: dto.goal.goalText,
      done: dto.goal.doneCount,
      total: dto.goal.totalCount,
    },
    // An area of the plan with no point and no work has nothing to say.
    areas: dto.areas
      .filter((a) => a.points > 0 || a.loggedMinutes > 0)
      .map(({ areaId, points, plannedMinutes, loggedMinutes }) => ({
        ...area(areaId),
        points,
        plannedMinutes,
        loggedMinutes,
      })),
    days: dto.days.map((day) => ({
      date: day.date,
      note: day.note,
      areas: day.areas.map(({ areaId, minutes }) => ({
        ...area(areaId),
        minutes,
      })),
      minutes: sum(day.areas.map(({ minutes }) => minutes)),
    })),
    plannedMinutes: sum(dto.areas.map((a) => a.plannedMinutes)),
    loggedMinutes: sum(dto.areas.map((a) => a.loggedMinutes)),
    best: dto.best,
    habit: dto.habit,
    tasks: dto.carryOver.flatMap((group) =>
      group.tasks.map(({ id, title }) => ({
        id,
        title,
        area: area(group.areaId),
      })),
    ),
  }
}
