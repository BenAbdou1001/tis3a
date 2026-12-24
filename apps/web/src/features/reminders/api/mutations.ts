import { useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  ReminderSettingsDto,
  ReminderSettingsUpdateRequest,
} from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { toast } from '@/shared/stores/toast-store'
import { currentPushEndpoint, dropPush, subscribePush } from '../lib/push'
import { remindersKeys } from './keys'
import { remindersService } from './service'

/** One change of the reminder settings. The control moves first; a failure puts it back. */
export const useSaveReminderSettings = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: ReminderSettingsUpdateRequest) =>
      remindersService.saveSettings(body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: remindersKeys.settings() })
      const previous = queryClient.getQueryData<ReminderSettingsDto>(
        remindersKeys.settings(),
      )
      if (previous) {
        queryClient.setQueryData<ReminderSettingsDto>(
          remindersKeys.settings(),
          {
            ...previous,
            ...body,
            prayers: { ...previous.prayers, ...body.prayers },
          },
        )
      }
      return { previous }
    },
    onError: (_error, _body, context) => {
      queryClient.setQueryData(remindersKeys.settings(), context?.previous)
      toast(t('common.failed'))
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: remindersKeys.all }),
  })
}

/** Mutes every reminder until the next Fajr, or lifts the mute. */
export const useMuteReminders = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (on: boolean) =>
      on ? remindersService.mute() : remindersService.unmute(),
    onError: () => toast(t('common.failed')),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: remindersKeys.all }),
  })
}

/** Subscribes this browser to web push and gives the API its subscription. */
export const useEnablePush = () =>
  useMutation({
    mutationFn: async () => {
      const publicKey = await remindersService.vapidKey()
      await remindersService.subscribe(await subscribePush(publicKey))
    },
  })

/** Deletes this browser's subscription on the server first, then in the browser, so a failure changes nothing. */
export const useDisablePush = () =>
  useMutation({
    mutationFn: async () => {
      const endpoint = await currentPushEndpoint()
      if (endpoint) {
        await remindersService.unsubscribe({ endpoint })
        await dropPush()
      }
    },
  })
