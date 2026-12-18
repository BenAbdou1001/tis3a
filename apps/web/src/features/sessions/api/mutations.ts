import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import type { SessionCreateRequest } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { toast } from '@/shared/stores/toast-store'
import type { Session } from '../types'
import { sessionsKeys, staleAfterSessionChange } from './keys'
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
