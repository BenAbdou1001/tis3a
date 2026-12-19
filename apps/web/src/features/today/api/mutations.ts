import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { TimerDto, TimerStartRequest, TodayDto } from '@tis3a/contracts'
import { errorMessage, t } from '@/shared/i18n/t'
import { timerScope } from '@/shared/lib/timer'
import { useFinishPromptStore } from '@/shared/stores/finish-prompt-store'
import { toast } from '@/shared/stores/toast-store'
import {
  staleAfterTimer,
  staleAfterTimerStart,
  staleAfterTimerStop,
  todayKeys,
} from './keys'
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

export const useStartTimer = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: TimerStartRequest) => todayService.startTimer(body),
    scope,
    onSuccess: async (timer) => {
      // FR-04 (W2.7): a new session answers an open finish question "not yet".
      useFinishPromptStore.getState().answer()
      putTimer(queryClient, timer)
      await refresh(queryClient, staleAfterTimerStart)
    },
    onError: failed(queryClient, staleAfterTimerStart),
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
        toast(t('today.focus.discarded'), {
          action: {
            label: t('common.undo'),
            onClick: () => restore.mutate(result.restoreToken),
          },
        })
      } else if (
        result.askFinishTask &&
        result.session.taskId &&
        result.session.taskTitle
      ) {
        useFinishPromptStore.getState().ask({
          taskId: result.session.taskId,
          taskTitle: result.session.taskTitle,
        })
      }
      await refresh(queryClient, staleAfterTimerStop)
    },
    onError: failed(queryClient, staleAfterTimerStop),
  })
}
