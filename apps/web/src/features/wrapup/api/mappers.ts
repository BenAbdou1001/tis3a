import type {
  AreaDto,
  MeDto,
  PlanDto,
  TodayDto,
  WeekRecapDto,
} from '@tis3a/contracts'
import {
  adjacentPlannableWeek,
  weekOf,
  wrapUpWeekStart,
} from '@/shared/lib/week'
import type { Recap, WrapUpWeek } from '../types'

/** This week's and last week's starts, from the server's local date (never the device clock). */
export const weeksOf = (me: MeDto, today: TodayDto) => {
  const thisWeek = weekOf(today.date, me.settings).start
  return {
    thisWeek,
    lastWeek: adjacentPlannableWeek(thisWeek, me.settings, -1).start,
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
  return {
    weekStart,
    nextWeekStart: adjacentPlannableWeek(weekStart, me.settings, 1).start,
    userId: me.id,
    done:
      weekStart === weeksOf(me, today).thisWeek &&
      thisPlan?.status === 'wrapped',
  }
}

/** Joins the recap with the area list for names and dots; an area missing from the list keeps its id as name. */
export const toRecap = (
  dto: WeekRecapDto,
  areas: readonly AreaDto[],
): Recap => {
  const area = (id: string) => {
    const found = areas.find((a) => a.id === id)
    return { name: found?.name ?? id, swatch: found?.swatch ?? 'slate' }
  }
  return {
    weekStart: dto.weekStart,
    goal: {
      text: dto.goal.goalText,
      done: dto.goal.doneCount,
      total: dto.goal.totalCount,
    },
    areas: dto.areas.map((a) => ({
      id: a.areaId,
      ...area(a.areaId),
      plannedMinutes: a.plannedMinutes,
      loggedMinutes: a.loggedMinutes,
      plannedPct: a.plannedPct,
      actualPct: a.actualPct,
    })),
    carryOver: dto.carryOver.map((group) => ({
      areaId: group.areaId,
      ...area(group.areaId),
      tasks: group.tasks.map((task) => ({ id: task.id, title: task.title })),
    })),
  }
}
