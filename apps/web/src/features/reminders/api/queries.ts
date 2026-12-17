import { queryOptions, useQuery } from '@tanstack/react-query'
import { remindersKeys } from './keys'
import { toDueReminder } from './mappers'
import { remindersService } from './service'

const DUE_POLL_MS = 60 * 1000
const ME_STALE_MS = 5 * 60 * 1000

export const reminderSettingsOptions = () =>
  queryOptions({
    queryKey: remindersKeys.settings(),
    queryFn: () => remindersService.settings(),
  })

export const useReminderSettings = () => useQuery(reminderSettingsOptions())

/** The reminder due now, asked every minute while the tab is visible and again when it gains focus. */
export function useDueReminder(enabled: boolean) {
  const due = useQuery({
    queryKey: remindersKeys.due(),
    queryFn: () => remindersService.due(),
    enabled,
    refetchInterval: DUE_POLL_MS,
    refetchOnWindowFocus: 'always',
  })
  const timezone = useQuery({
    queryKey: remindersKeys.me,
    queryFn: () => remindersService.me(),
    select: (me) => me.settings.timezone,
    staleTime: ME_STALE_MS,
    enabled,
  })
  return enabled && due.data
    ? toDueReminder(due.data, timezone.data ?? null)
    : null
}
