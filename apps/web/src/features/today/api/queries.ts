import type { QueryClient } from '@tanstack/react-query'
import { queryOptions, useQuery } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { loadPage } from '@/shared/lib/load-page'
import { adjacentWeek, weekOf } from '@/shared/lib/week'
import { hasSessionFlag, weekReviewedFlag } from '@/shared/lib/session-flags'
import { usePaintedFirstWeek } from '@/shared/stores/first-week-store'
import { todayKeys } from './keys'
import { toToday, toTodayArea, toTodayTask } from './mappers'
import { todayService } from './service'

export const todayQueryOptions = () =>
  queryOptions({
    queryKey: todayKeys.all,
    queryFn: () => todayService.get(),
    select: toToday,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  })

export const useToday = () => useQuery(todayQueryOptions())

const ME_STALE_MS = 5 * 60_000

const meOptions = () =>
  queryOptions({
    queryKey: todayKeys.me,
    queryFn: () => todayService.me(),
    staleTime: ME_STALE_MS,
  })

const planOptions = (weekStart: string) =>
  queryOptions({
    queryKey: todayKeys.plan(weekStart),
    queryFn: () => todayService.plan(weekStart),
  })

const areasOptions = () =>
  queryOptions({
    queryKey: todayKeys.areas,
    queryFn: () => todayService.areas(),
    select: (dtos) => dtos.map(toTodayArea),
  })

const tasksOptions = () =>
  queryOptions({
    queryKey: todayKeys.tasks,
    queryFn: () => todayService.tasks(),
    select: (dtos) => dtos.map(toTodayTask),
  })

/** The plans that say whether a wrap-up is due, and without a plan the one that may wait for next week. */
async function prefetchPlans(queryClient: QueryClient) {
  const [{ settings }, { date, plan }] = await Promise.all([
    queryClient.ensureQueryData(meOptions()),
    queryClient.ensureQueryData(todayQueryOptions()),
  ])
  const week = weekOf(date, settings)
  const lastWeek = adjacentWeek(week.start, settings, -1).start
  await loadPage(
    queryClient.ensureQueryData(planOptions(lastWeek)),
    week.end === date
      ? queryClient.ensureQueryData(planOptions(week.start))
      : Promise.resolve(),
    // Without a plan the first-week card asks for this week's and the next: both must be there when the page paints.
    plan
      ? Promise.resolve()
      : loadPage(
          queryClient.ensureQueryData(planOptions(week.start)),
          queryClient.ensureQueryData(
            planOptions(adjacentWeek(week.start, settings, 1).start),
          ),
        ),
  )
}

/** The route loader's prefetch: the day, its areas and tasks, and the plans behind the wrap-up card. */
export const prefetchToday = (queryClient: QueryClient) =>
  loadPage(
    prefetchPlans(queryClient),
    queryClient.ensureQueryData(areasOptions()),
    queryClient.ensureQueryData(tasksOptions()),
  )

const never = () => () => {}

/**
 * Where the end of the week stands on Today. `due`: `lastWeek` while last week's plan is still open (never wrapped up),
 * `thisWeek` on the last day of the week until its plan is wrapped, else `null`. `done`: the week wrapped up tonight, or
 * last week when this tab just did it; its minutes, for its image.
 */
export function useWrapUp(date: string | undefined): {
  /** The week that is due. */
  weekStart: string
  /** The last day of this week. */
  weekEnd: string
  due: 'lastWeek' | 'thisWeek' | null
  done: { weekStart: string; minutes: number; late: boolean } | null
} {
  const settings = useQuery(meOptions()).data?.settings
  const week = settings && date ? weekOf(date, settings) : undefined
  const thisWeek = week?.start ?? ''
  const lastWeek =
    settings && week ? adjacentWeek(week.start, settings, -1).start : 'last'
  const lastDay = week !== undefined && week.end === date
  const lastPlan = useQuery({
    ...planOptions(lastWeek),
    enabled: week !== undefined,
  })
  const thisPlan = useQuery({ ...planOptions(thisWeek), enabled: lastDay })
  const justReviewed = useSyncExternalStore(
    never,
    () => hasSessionFlag(weekReviewedFlag(lastWeek)),
    () => false,
  )
  const isLate = justReviewed && lastPlan.data?.status === 'wrapped'
  const reviewed =
    lastDay && thisPlan.data?.status === 'wrapped'
      ? thisWeek
      : isLate
        ? lastWeek
        : null
  const recap = useQuery({
    queryKey: todayKeys.recap(reviewed ?? ''),
    queryFn: () => todayService.recap(reviewed ?? ''),
    enabled: reviewed !== null,
  })
  const minutes =
    recap.data?.areas.reduce((sum, area) => sum + area.loggedMinutes, 0) ?? 0
  return {
    weekStart: lastPlan.data?.status === 'active' ? lastWeek : thisWeek,
    weekEnd: week?.end ?? '',
    due:
      lastPlan.data?.status === 'active'
        ? 'lastWeek'
        : lastDay && thisPlan.data?.status === 'active'
          ? 'thisWeek'
          : null,
    done:
      reviewed && minutes
        ? { weekStart: reviewed, minutes, late: reviewed === lastWeek }
        : null,
  }
}

/**
 * The first day of next week when only that one is planned (a first plan made on the last evening of a week), else
 * `null`; `undefined` until known.
 */
export function usePlannedNext(date: string | undefined, hasPlan: boolean) {
  const settings = useQuery(meOptions()).data?.settings
  const next =
    settings && date
      ? adjacentWeek(weekOf(date, settings).start, settings, 1).start
      : undefined
  const plan = useQuery({
    ...planOptions(next ?? ''),
    enabled: next !== undefined && !hasPlan,
  })
  return plan.isPending ? undefined : plan.data ? next : null
}

/**
 * Whose day it is, how far they are with their first week, and whether Today must offer to plan it: its form was left
 * half-way, or nothing was ever planned (no area). A plan made since, on any device, ends it.
 */
export function useFirstWeekGuide(date: string | undefined) {
  const me = useQuery(meOptions())
  const areas = useQuery(areasOptions())
  const first = usePaintedFirstWeek(me.data?.id)
  const open = first.step !== null || areas.data?.length === 0
  // Tonight belongs to nothing planned yet: the plan to look for is the one that starts after it.
  const from =
    date && first.from && first.from > date ? first.from : (date ?? '')
  const plan = useQuery({
    ...planOptions(
      me.data && from ? weekOf(from, me.data.settings).start : from,
    ),
    enabled: me.data !== undefined && from !== '' && open,
  })
  return {
    owner: me.data?.id,
    name: me.data?.displayName ?? '',
    first,
    isDue: open && plan.data === null,
  }
}

export const useTodayAreas = () => useQuery(areasOptions())

/** Every task: the picker offers the open ones, a running timer names its own by id. */
export const useTodayTasks = () => useQuery(tasksOptions())
