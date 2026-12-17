import { useState, useSyncExternalStore } from 'react'
import { Share } from 'lucide-react'
import { PRAYERS, REMINDER_LEAD_MINUTES } from '@tis3a/contracts'
import type { ReminderLeadMinutes } from '@tis3a/contracts'
import { Segmented } from '@/shared/components/common/Segmented'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Switch } from '@/shared/components/ui/switch'
import { errorMessage, t } from '@/shared/i18n/t'
import { leadLabel } from '../api/mappers'
import {
  useDisablePush,
  useEnablePush,
  useSaveReminderSettings,
} from '../api/mutations'
import { useReminderSettings } from '../api/queries'
import { pushState } from '../lib/push'
import type { PushState } from '../lib/push'

// The browser's push state never changes on its own while the page is open; the answer to the prompt is kept in state.
const noSubscription = () => () => {}

// The shadcn thumb slides right when checked; right to left it must slide toward the end (left) instead.
const RTL_SWITCH = 'rtl:*:data-[state=checked]:-translate-x-[calc(100%-2px)]'

const leadOptions = REMINDER_LEAD_MINUTES.map((minutes) => ({
  value: String(minutes),
  label: leadLabel(minutes),
}))

/** The "تذكير الصلاة" row: the master switch, the browser permission, the five prayers and the lead time. */
export function RemindersSettings() {
  const settings = useReminderSettings()
  const save = useSaveReminderSettings()
  const enablePush = useEnablePush()
  const disablePush = useDisablePush()
  const browser = useSyncExternalStore<PushState | null>(
    noSubscription,
    pushState,
    () => null,
  )
  const [answer, setAnswer] = useState<NotificationPermission | null>(null)
  const push = answer ?? browser

  if (settings.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-sm text-destructive">
          {t('reminders.failed')} {errorMessage(settings.error)}
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => void settings.refetch()}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  if (!settings.data) {
    return (
      <>
        <output className="sr-only">{t('common.pending')}</output>
        <Skeleton aria-hidden="true" className="h-11 w-full" />
      </>
    )
  }

  const { enabled, prayers, leadMinutes } = settings.data

  const toggle = (on: boolean) => {
    save.mutate({ enabled: on })
    if (on && push === 'granted') {
      enablePush.mutate()
    }
    // A permission revoked after subscribing still leaves a subscription to delete.
    if (!on && (push === 'granted' || push === 'denied')) {
      disablePush.mutate()
    }
  }

  // Called from the button under the explanation, so the prompt always follows it.
  const askPermission = async () => {
    const result = await Notification.requestPermission()
    setAnswer(result)
    if (result === 'granted') {
      enablePush.mutate()
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
        <span className="text-sm font-medium">{t('reminders.master')}</span>
        <Switch
          className={RTL_SWITCH}
          checked={enabled}
          onCheckedChange={toggle}
        />
      </label>
      {enabled ? (
        <>
          {push === 'default' ? (
            <div className="flex flex-col items-start gap-2">
              <p className="text-sm text-muted-foreground">
                {t('reminders.explain')}
              </p>
              <Button
                type="button"
                className="h-11"
                onClick={() => void askPermission()}
              >
                {t('reminders.allow')}
              </Button>
            </div>
          ) : null}
          {push === 'ios-install' ? (
            <Alert>
              <Share aria-hidden="true" />
              <AlertTitle className="line-clamp-none">
                {t('reminders.iosInstall')}
              </AlertTitle>
              <AlertDescription>{t('reminders.iosSteps')}</AlertDescription>
            </Alert>
          ) : null}
          {push === 'denied' ||
          push === 'unsupported' ||
          push === 'ios-install' ? (
            <p className="text-sm text-muted-foreground">
              {t('reminders.inAppOnly')}
            </p>
          ) : null}
          {enablePush.isError ? (
            <div role="alert" className="flex flex-col items-start gap-2">
              <p className="text-sm text-destructive">
                {t('reminders.pushFailed')} {errorMessage(enablePush.error)}
              </p>
              <Button
                type="button"
                variant="outline"
                className="h-11"
                onClick={() => enablePush.mutate()}
              >
                {t('common.retry')}
              </Button>
            </div>
          ) : null}
          <fieldset className="flex flex-col">
            <legend className="mb-1 text-sm text-muted-foreground">
              {t('reminders.prayers')}
            </legend>
            {PRAYERS.map((prayer) => (
              <label
                key={prayer}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm"
              >
                <span>{t(`prayers.${prayer}`)}</span>
                <Switch
                  className={RTL_SWITCH}
                  checked={prayers[prayer]}
                  onCheckedChange={(on) =>
                    save.mutate({ prayers: { [prayer]: on } })
                  }
                />
              </label>
            ))}
          </fieldset>
          <div className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              {t('reminders.lead')}
            </p>
            <Segmented
              className="grid grid-cols-3 rounded-3xl sm:grid-cols-5"
              label={t('reminders.lead')}
              options={leadOptions}
              value={String(leadMinutes)}
              onValueChange={(minutes) =>
                save.mutate({
                  leadMinutes: Number(minutes) as ReminderLeadMinutes,
                })
              }
            />
          </div>
        </>
      ) : null}
    </div>
  )
}
