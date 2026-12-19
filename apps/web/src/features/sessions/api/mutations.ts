import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { SessionCreateRequest, TodayDto } from '@tis3a/contracts'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { timerScope } from '@/shared/lib/timer'
import { useFinishPromptStore } from '@/shared/stores/finish-prompt-store'
import { toast } from '@/shared/stores/toast-store'
import type { Session } from '../types'
import {
  sessionsKeys,
  staleAfterSessionChange,
  staleAfterTaskDone,
  staleAfterTimerStop,
} from './keys'
import { toOverlapSpan, toSession } from './mappers'
import { sessionsService } from './service'

const refresh = (queryClient: QueryClient) =>
  Promise.all(
    staleAfterSessionChange.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  )

/** Runs `undo`, tells when it fails, and refreshes the lists either way. */
const undoWith = (queryClient: QueryClient, undo: () => Promise<unknown>) =>
  void undo()
    .catch(() => toast(t('common.failed')))
    .finally(() => refresh(queryClient))

/** Logs past work; the toast's Undo deletes it again. */
export const useLogSession = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      body,
    }: {
      body: SessionCreateRequest
      areaName: string
    }) => toSession(await sessionsService.create(body)),
    onSuccess: async (session, { areaName }) => {
      toast(
        t('sessions.log.logged', {
          length: duration(session.minutes),
          area: areaName,
        }),
        {
          action: {
            label: t('common.undo'),
            onClick: () =>
              undoWith(queryClient, () => sessionsService.remove(session.id)),
          },
        },
      )
      await refresh(queryClient)
    },
    // A session the list did not have (logged elsewhere) is in the way: fetch it, so the form counts it.
    onError: (error) =>
      toOverlapSpan(error)
        ? queryClient.invalidateQueries({ queryKey: sessionsKeys.all })
        : undefined,
  })
}

/** Deletes at once; the toast's Undo restores the session (react.md §6: Undo, not a confirmation). */
export const useDeleteSession = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (session: Session) => sessionsService.remove(session.id),
    onSuccess: async (_result, session) => {
      toast(t('sessions.session.deleted'), {
        action: {
          label: t('common.undo'),
          onClick: () =>
            undoWith(queryClient, () => sessionsService.restore(session.id)),
        },
      })
      await refresh(queryClient)
    },
  })
}

const refreshAll = (
  queryClient: QueryClient,
  keys: readonly (readonly string[])[],
) =>
  Promise.all(
    keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  )

/** Brings back, with its original start, a timer discarded under 5 s ago. */
const useRestoreTimer = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (restoreToken: string) =>
      sessionsService.restoreTimer({ restoreToken }),
    scope: timerScope,
    onSettled: () => refreshAll(queryClient, staleAfterTimerStop),
    onError: (error) => toast(errorMessage(error)),
  })
}

/**
 * Stop from the top bar. Under 5 minutes nothing is saved and the toast's Undo restores the timer; a saved session on
 * an open task asks "Finished «task»?".
 */
export const useStopTimer = () => {
  const queryClient = useQueryClient()
  const restore = useRestoreTimer()
  const ask = useFinishPromptStore((state) => state.ask)
  return useMutation({
    mutationFn: () => sessionsService.stopTimer(),
    scope: timerScope,
    onSuccess: async (result) => {
      // A focus refetch in flight would write the stopped timer back.
      await queryClient.cancelQueries({ queryKey: sessionsKeys.timer })
      queryClient.setQueryData(sessionsKeys.timer, null)
      // Today's copy of the same timer, so its panel leaves the running state at once.
      queryClient.setQueryData<TodayDto>(
        sessionsKeys.today,
        (today) => today && { ...today, timer: null },
      )
      if (result.discarded) {
        toast(t('sessions.timer.discarded'), {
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
        ask({
          taskId: result.session.taskId,
          taskTitle: result.session.taskTitle,
        })
      }
      await refreshAll(queryClient, staleAfterTimerStop)
    },
    onError: (error) => {
      toast(errorMessage(error))
      void refreshAll(queryClient, staleAfterTimerStop)
    },
  })
}

/** "نعم، أنجزتها": marks the asked task done and closes the question. */
export const useFinishTask = () => {
  const queryClient = useQueryClient()
  const answer = useFinishPromptStore((state) => state.answer)
  return useMutation({
    mutationFn: (taskId: string) => sessionsService.finishTask(taskId),
    onSuccess: async () => {
      answer()
      await refreshAll(queryClient, staleAfterTaskDone)
    },
  })
}
