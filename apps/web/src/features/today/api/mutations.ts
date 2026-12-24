import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type {
  Block,
  TimerDto,
  TimerStartRequest,
  TimerStopResponse,
  TodayBlockDto,
  TodayDto,
  WeekDto,
} from '@tis3a/contracts'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import { timerScope } from '@/shared/lib/timer'
import { useFinishPromptStore } from '@/shared/stores/finish-prompt-store'
import { toast } from '@/shared/stores/toast-store'
import {
  staleAfterCreate,
  staleAfterDivide,
  staleAfterTimer,
  staleAfterTimerStart,
  staleAfterTimerStop,
  todayKeys,
} from './keys'
import type { DayPart } from '../types'
import { todayService } from './service'

// The timer lives on the server (GET /v1/today carries it); the focus panel starts, pauses, resumes and stops it here.

const refresh = (
  queryClient: QueryClient,
  keys: readonly (readonly string[])[] = staleAfterTimer,
) =>
  Promise.all(
    keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  )

const scope = timerScope

/** The server clock now, as the cached Today knows it (its `serverNow` moved on by the device clock). */
const serverNow = (queryClient: QueryClient): string => {
  const state = queryClient.getQueryState<TodayDto>(todayKeys.all)
  const ms = state?.data
    ? Date.parse(state.data.serverNow) + Date.now() - state.dataUpdatedAt
    : Date.now()
  return new Date(ms).toISOString()
}

/**
 * Writes `timer` into the cached Today so the panel moves before the refetch. `serverNow` moves too: the write resets
 * the cache's received time, and "now" is counted from both.
 */
const putTimer = (
  queryClient: QueryClient,
  timer: TimerDto | null,
  now = timer?.serverNow ?? serverNow(queryClient),
) => {
  queryClient.setQueryData<TodayDto>(
    todayKeys.all,
    (today) => today && { ...today, timer, serverNow: now },
  )
  // The top bar's copy of the same server timer (sessions feature), so it moves in the same frame.
  queryClient.setQueryData<TimerDto | null>(
    todayKeys.timer,
    () => timer && { ...timer, serverNow: now },
  )
}

const failed =
  (queryClient: QueryClient, keys?: readonly (readonly string[])[]) =>
  (error: unknown) => {
    toast(errorMessage(error))
    void refresh(queryClient, keys)
  }

/** What a stop did: "saved · 32 min · Work", or nothing saved under 5 minutes. */
const sayStopped = (result: TimerStopResponse) =>
  toast(
    result.discarded
      ? t('today.timer.discarded')
      : t('today.timer.saved', {
          length: duration(result.session.minutes),
          area: result.session.areaName ?? t('today.timer.archivedArea'),
        }),
  )

/** Starts a timer. While another runs (`switching`), that one is stopped first, as its own stop button would. */
export const useStartTimer = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      switching,
      ...body
    }: TimerStartRequest & { switching?: boolean }) => {
      if (switching) {
        sayStopped(await todayService.stopTimer())
        // Now, not after the start: were the start to fail, no timer runs.
        putTimer(queryClient, null)
      }
      return todayService.startTimer(body)
    },
    scope,
    onSuccess: async (timer) => {
      // FR-04 (W2.7): a new session answers an open finish question "not yet".
      useFinishPromptStore.getState().answer()
      putTimer(queryClient, timer)
      await refresh(queryClient, staleAfterTimerStop)
    },
    onError: failed(queryClient, staleAfterTimerStop),
  })
}

/** Picks, changes or clears the task of the running timer; its time goes on. */
export const useSetTimerTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (taskId: string | null) =>
      todayService.setTimerTask({ taskId }),
    scope,
    onSuccess: async (timer) => {
      putTimer(queryClient, timer)
      await refresh(queryClient)
    },
    onError: failed(queryClient),
  })
}

/** An area typed in the picker; resolves once the lists show it, so the timer can name it. */
export const useCreateArea = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => todayService.createArea({ name }),
    onSuccess: () => refresh(queryClient, staleAfterCreate),
    onError: (error) => toast(errorMessage(error)),
  })
}

/** A task typed in the picker, of this week; resolves once the lists show it. */
export const useCreateTask = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { title: string; areaId: string }) =>
      todayService.createTask({ ...body, thisWeek: true }),
    onSuccess: () => refresh(queryClient, staleAfterCreate),
    onError: (error) => toast(errorMessage(error)),
  })
}

type Division = TodayBlockDto['division']

/**
 * Writes a block's division into every cached copy of its day: Today (when it is that day) and the weeks. `serverNow`
 * moves with Today, as in `putTimer`.
 */
const putDivision = (
  queryClient: QueryClient,
  date: string | undefined,
  block: Block,
  division: Division,
) => {
  const now = serverNow(queryClient)
  const swap = (blocks: TodayBlockDto[]) =>
    blocks.map((b) => (b.name === block ? { ...b, division } : b))
  queryClient.setQueryData<TodayDto>(todayKeys.all, (today) =>
    today && today.date === date
      ? { ...today, serverNow: now, blocks: swap(today.blocks) }
      : today,
  )
  queryClient.setQueriesData<WeekDto>(
    { queryKey: todayKeys.weeks },
    (week) =>
      week && {
        ...week,
        days: week.days.map((day) =>
          day.date === date ? { ...day, blocks: swap(day.blocks) } : day,
        ),
      },
  )
}

/** The division cached for a block, from Today or from a week. */
const cachedDivision = (
  queryClient: QueryClient,
  date: string | undefined,
  block: Block,
): Division => {
  const today = queryClient.getQueryData<TodayDto>(todayKeys.all)
  const days = queryClient
    .getQueriesData<WeekDto>({ queryKey: todayKeys.weeks })
    .flatMap(([, week]) => week?.days ?? [])
  const day = [...(today ? [today] : []), ...days].find(
    (entry) => entry.date === date,
  )
  return day?.blocks.find((b) => b.name === block)?.division ?? null
}

const lastDivide = (queryClient: QueryClient) =>
  queryClient.isMutating({ mutationKey: todayKeys.divide }) === 1

/**
 * Divides a block of one day (`date`, today when absent), for that day only; `parts: null` brings the suggestion back.
 * Instant, as a stepper needs: the caches change first, the saves run in order, and only the last one reads again.
 */
export const useDivideBlock = (date?: string) => {
  const queryClient = useQueryClient()
  const day = () =>
    date ?? queryClient.getQueryData<TodayDto>(todayKeys.all)?.date
  return useMutation({
    mutationKey: todayKeys.divide,
    scope: { id: 'today-divide' },
    mutationFn: async ({
      block,
      parts,
    }: {
      block: Block
      /** Where the parts begin, in minutes since local midnight. */
      start: number
      parts: DayPart[] | null
    }) => {
      await (parts
        ? todayService.divide(block, { date, parts })
        : todayService.undivide(block, date))
    },
    onMutate: async ({ block, start, parts }) => {
      await Promise.all(
        staleAfterDivide.map((queryKey) =>
          queryClient.cancelQueries({ queryKey }),
        ),
      )
      const before = cachedDivision(queryClient, day(), block)
      putDivision(
        queryClient,
        day(),
        block,
        parts && { start: hm(start), parts },
      )
      return { before }
    },
    onError: (error, { block }, context) => {
      // A later change is still on its way with the whole division: it stands.
      if (context && lastDivide(queryClient)) {
        putDivision(queryClient, day(), block, context.before)
      }
      toast(errorMessage(error))
    },
    onSettled: () =>
      lastDivide(queryClient)
        ? refresh(queryClient, staleAfterDivide)
        : undefined,
  })
}

/** Pause and resume are instant controls: optimistic, rolled back on an error (data-layer). */
const usePauseOrResume = (pause: boolean) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      pause ? todayService.pauseTimer() : todayService.resumeTimer(),
    scope,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: todayKeys.all })
      const before = queryClient.getQueryData<TodayDto>(todayKeys.all)
      const timer = before?.timer
      if (timer) {
        const now = serverNow(queryClient)
        const pausedFor = timer.pausedAt
          ? Math.round((Date.parse(now) - Date.parse(timer.pausedAt)) / 1000)
          : 0
        putTimer(
          queryClient,
          pause
            ? { ...timer, pausedAt: timer.pausedAt ?? now, serverNow: now }
            : {
                ...timer,
                pausedAt: null,
                pausedSeconds: timer.pausedSeconds + pausedFor,
                serverNow: now,
              },
        )
      }
      return { before }
    },
    onSuccess: (timer) => putTimer(queryClient, timer),
    onError: (error, _vars, context) => {
      if (context?.before) {
        queryClient.setQueryData(todayKeys.all, context.before)
      }
      toast(errorMessage(error))
    },
    onSettled: () => refresh(queryClient),
  })
}

export const usePauseTimer = () => usePauseOrResume(true)
export const useResumeTimer = () => usePauseOrResume(false)

/** Brings back, with its original start, a timer discarded under 5 s ago; queued with the other timer taps. */
const useRestoreTimer = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (restoreToken: string) =>
      todayService.restoreTimer({ restoreToken }),
    scope,
    onSuccess: async (timer) => {
      putTimer(queryClient, timer)
      await refresh(queryClient, staleAfterTimerStart)
    },
    onError: () => {
      toast(t('common.failed'))
      void refresh(queryClient, staleAfterTimerStart)
    },
  })
}

/** Stops and saves; under 5 minutes nothing is saved and the toast's Undo brings the same timer back (5 s). */
export const useStopTimer = () => {
  const queryClient = useQueryClient()
  const restore = useRestoreTimer()
  return useMutation({
    mutationFn: () => todayService.stopTimer(),
    scope,
    onSuccess: async (result) => {
      putTimer(queryClient, null)
      if (result.discarded) {
        toast(t('today.timer.discarded'), {
          action: {
            label: t('common.undo'),
            onClick: () => restore.mutate(result.restoreToken),
          },
        })
      } else {
        sayStopped(result)
        const { taskId, taskTitle } = result.session
        if (result.askFinishTask && taskId && taskTitle) {
          useFinishPromptStore.getState().ask({ taskId, taskTitle })
        }
      }
      await refresh(queryClient, staleAfterTimerStop)
    },
    onError: failed(queryClient, staleAfterTimerStop),
  })
}
