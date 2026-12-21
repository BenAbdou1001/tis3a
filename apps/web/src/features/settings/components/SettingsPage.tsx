import type { ReactNode } from 'react'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { useSettingsMe } from '../api/queries'
import { AccountRow } from './AccountRow'
import { DataRow } from './DataRow'
import { LocationRow } from './LocationRow'
import { SettingsRow } from './SettingsRow'
import { WeekRow } from './WeekRow'
import { YourDayRow } from './YourDayRow'

interface SettingsPageProps {
  /** The habits list inside "Your day" (W4.1). */
  habits?: ReactNode
  /** The prayer reminders row (W1.7). */
  reminders?: ReactNode
  /** Signing out belongs to auth: the route passes it in. */
  onSignOut?: () => void
  signingOut?: boolean
}

/** Settings: account, location & prayer times, your day, prayer reminders, week, your data. */
export function SettingsPage({
  habits,
  reminders,
  onSignOut,
  signingOut,
}: SettingsPageProps) {
  const me = useSettingsMe()

  if (me.isError) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={t('settings.title')} />
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm text-destructive">
            {t('settings.failed')} {errorMessage(me.error)}
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => void me.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      </div>
    )
  }
  if (!me.data) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={t('settings.title')} />
        <output className="sr-only">{t('common.pending')}</output>
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} aria-hidden="true" className="h-28 w-full" />
        ))}
      </div>
    )
  }

  const settings = me.data
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
      <PageHeader
        eyebrow={
          <>
            {settings.name} ·{' '}
            {/* An address keeps its case and reads left to right. */}
            <bdi dir="ltr" className="normal-case">
              {settings.email}
            </bdi>
          </>
        }
        title={t('settings.title')}
      />
      <AccountRow
        settings={settings}
        onSignOut={onSignOut}
        signingOut={signingOut}
      />
      <LocationRow settings={settings} />
      <YourDayRow settings={settings} habits={habits} />
      <SettingsRow title={t('settings.reminders.title')}>
        {reminders ?? (
          <p className="text-sm text-muted-foreground">{t('settings.soon')}</p>
        )}
      </SettingsRow>
      <WeekRow settings={settings} />
      <DataRow />
    </div>
  )
}
