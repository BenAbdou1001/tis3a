import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { Collapse } from '@/shared/components/common/Collapse'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { hasSessionFlag, setSessionFlag } from '@/shared/lib/session-flags'
import { cn } from '@/shared/lib/utils'
import { useDueReminder, useReminderSettings } from '../api/queries'
import { refreshWorker } from '../lib/push'

const dismissedFlag = (key: string) => `reminder-dismissed:${key}`

/** The calm line under the top bar from a reminder's time until its prayer; dismissed once per prayer and day. */
export function ReminderBanner() {
  const settings = useReminderSettings()
  const due = useDueReminder(settings.data?.enabled === true)
  // The reminder that has passed or was dismissed while the page is open.
  const [hidden, setHidden] = useState<string | null>(null)
  const key = due?.key
  const endsAt = due?.endsAt

  // Mounted on every app page: the place to bring an older service worker up to date, once.
  useEffect(() => {
    void refreshWorker().catch(() => undefined)
  }, [])

  useEffect(() => {
    if (key === undefined || endsAt === undefined) {
      return
    }
    const timer = window.setTimeout(() => setHidden(key), endsAt - Date.now())
    return () => window.clearTimeout(timer)
  }, [key, endsAt])

  if (!due) {
    return null
  }

  const [before, after = ''] = t('reminders.banner', {
    prayer: due.prayer,
    minutes: due.minutesTo,
  }).split('{time}')
  const open = hidden !== due.key && !hasSessionFlag(dismissedFlag(due.key))
  return (
    // Folded, it gives back the page's gap too.
    <Collapse
      key={due.key}
      open={open}
      className={cn('starting:-mb-6', !open && '-mb-6')}
    >
      <output className="flex items-center gap-2 rounded-xl border bg-card ps-4 pe-1 text-sm text-card-foreground">
        <span className="flex-1 py-2">
          {before}
          <span className="font-num">{due.time}</span>
          {after}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t('reminders.dismiss')}
          onClick={() => {
            setSessionFlag(dismissedFlag(due.key))
            setHidden(due.key)
            // The button goes with the banner: keyboard focus moves to the page, not back to the document.
            document.getElementById('main-content')?.focus()
          }}
        >
          <X aria-hidden="true" />
        </Button>
      </output>
    </Collapse>
  )
}
