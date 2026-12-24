import { useId, useState, useSyncExternalStore } from 'react'
import { Share } from 'lucide-react'
import { REMINDER_LEAD_MINUTES } from '@tis3a/contracts'
import type { ReminderLeadMinutes } from '@tis3a/contracts'
import { LabeledSelect } from '@/shared/components/common/LabeledSelect'
import { SettingsItem } from '@/shared/components/common/SettingsItem'
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Switch } from '@/shared/components/ui/switch'
import { errorMessage, t } from '@/shared/i18n/t'
import { RTL_SWITCH } from '@/shared/lib/rtl'
import { cn } from '@/shared/lib/utils'
import { isMuted, leadLabel } from '../api/mappers'
import {
  useDisablePush,
  useEnablePush,
  useMuteReminders,
  useSaveReminderSettings,
} from '../api/mutations'
import { useReminderSettings } from '../api/queries'
import { pushState } from '../lib/push'
import type { PushState } from '../lib/push'

// The browser's push state never changes on its own while the page is open; the answer to the prompt is kept in state.
const noSubscription = () => () => {}

const leadOptions = () =>
  REMINDER_LEAD_MINUTES.map((minutes) => ({
    value: String(minutes),
    label:
      minutes === 0
        ? leadLabel(minutes)
        : t('reminders.before', { lead: leadLabel(minutes) }),
  }))

// The switch is 20px tall: the area to press reaches past it.
const SWITCH = cn(RTL_SWITCH, 'relative after:absolute after:-inset-3')

/** The "تذكير الصلاة" card: the master switch, the browser permission, the lead time and the mute; each prayer has its own switch (`PrayerReminder`). */
export function RemindersSettings() {
  const settings = useReminderSettings()
  const save = useSaveReminderSettings()
  const mute = useMuteReminders()
  const masterId = useId()
  const muteId = useId()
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
      <div
        role="alert"
        className="flex flex-col items-start gap-2 px-5 py-4 sm:px-8"
      >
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
      <div className="px-5 py-4 sm:px-8">
        <output className="sr-only">{t('common.pending')}</output>
        <Skeleton aria-hidden="true" className="h-11 w-full" />
      </div>
    )
  }

  const { enabled, leadMinutes } = settings.data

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

  // Called from the line that explains it, so the prompt never comes first.
  const askPermission = async () => {
    const result = await Notification.requestPermission()
    setAnswer(result)
    if (result === 'granted') {
      enablePush.mutate()
    }
  }

  const inAppOnly =
    enabled &&
    (push === 'denied' || push === 'unsupported' || push === 'ios-install')

  return (
    <>
      <SettingsItem
        inline
        label={t('reminders.master')}
        htmlFor={masterId}
        description={
          inAppOnly ? (
            t('reminders.inAppOnly')
          ) : enabled && push === 'default' ? (
            // The line says why, and pressing it opens the browser's question.
            // `ring` is lapis that stays readable on the dark card.
            <Button
              type="button"
              variant="link"
              className="relative h-auto p-0 text-start font-normal whitespace-normal text-ring underline after:absolute after:-inset-3"
              onClick={() => void askPermission()}
            >
              {t('reminders.allow')}
            </Button>
          ) : null
        }
      >
        <Switch
          id={masterId}
          className={SWITCH}
          checked={enabled}
          onCheckedChange={toggle}
        />
      </SettingsItem>
      {enabled && push === 'ios-install' ? (
        <div className="px-5 py-4 sm:px-8">
          <Alert>
            <Share aria-hidden="true" />
            <AlertTitle className="line-clamp-none">
              {t('reminders.iosInstall')}
            </AlertTitle>
            <AlertDescription>{t('reminders.iosSteps')}</AlertDescription>
          </Alert>
        </div>
      ) : null}
      {enabled && enablePush.isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2 px-5 py-4 sm:px-8"
        >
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
      <LabeledSelect
        label={t('reminders.lead')}
        value={String(leadMinutes)}
        options={leadOptions()}
        disabled={!enabled}
        onChange={(minutes) =>
          save.mutate({ leadMinutes: Number(minutes) as ReminderLeadMinutes })
        }
      />
      <SettingsItem inline label={t('reminders.mute')} htmlFor={muteId}>
        <Switch
          id={muteId}
          className={SWITCH}
          disabled={!enabled}
          checked={mute.isPending ? mute.variables : isMuted(settings.data)}
          onCheckedChange={(on) => mute.mutate(on)}
        />
      </SettingsItem>
    </>
  )
}
