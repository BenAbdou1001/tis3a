import { Bell } from 'lucide-react'
import type { Prayer } from '@tis3a/contracts'
import { Switch } from '@/shared/components/ui/switch'
import { t } from '@/shared/i18n/t'
import { RTL_SWITCH } from '@/shared/lib/rtl'
import { leadLabel } from '../api/mappers'
import { useSaveReminderSettings } from '../api/mutations'
import { useReminderSettings } from '../api/queries'

/** The reminder of one prayer: how long before, and its switch. Nothing while the reminders are off (`RemindersSettings`). */
export function PrayerReminder({ prayer }: { prayer: Prayer }) {
  const settings = useReminderSettings().data
  const save = useSaveReminderSettings()
  if (!settings?.enabled) {
    return null
  }
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
      <Bell aria-hidden="true" className="size-4 shrink-0" />
      <span className="flex-1">
        <span className="sr-only">
          {t('reminders.prayer', { prayer: t(`prayers.${prayer}`) })}
        </span>{' '}
        {leadLabel(settings.leadMinutes)}
      </span>
      <Switch
        className={RTL_SWITCH}
        checked={settings.prayers[prayer]}
        onCheckedChange={(on) => save.mutate({ prayers: { [prayer]: on } })}
      />
    </label>
  )
}
