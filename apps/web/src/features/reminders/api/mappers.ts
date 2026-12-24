import type {
  ReminderDueDto,
  ReminderLeadMinutes,
  ReminderSettingsDto,
} from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { duration, hmIn } from '@/shared/lib/date'
import type { DueReminder } from '../types'

/** The banner's reminder; the time reads at the user's place. */
export const toDueReminder = (
  dto: ReminderDueDto,
  timezone: string | null,
): DueReminder => ({
  // One prayer on one day: its instant names it.
  key: `${dto.prayer}@${dto.at}`,
  prayer: t(`prayers.${dto.prayer}`),
  minutesTo: dto.minutesTo,
  time: hmIn(timezone ?? undefined, dto.at),
  endsAt: Date.parse(dto.at),
})

/** "عند الأذان" for 0, otherwise "15 د". */
export const leadLabel = (minutes: ReminderLeadMinutes): string =>
  minutes === 0 ? t('reminders.atAdhan') : duration(minutes)

/** Muted until the next Fajr; the API keeps the instant after it has passed. */
export const isMuted = ({ mutedUntil }: ReminderSettingsDto): boolean =>
  mutedUntil !== null && Date.parse(mutedUntil) > Date.now()
