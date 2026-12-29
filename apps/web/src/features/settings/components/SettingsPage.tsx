import type { ReactNode } from 'react'
import type { Prayer } from '@tis3a/contracts'
import { PageHeader } from '@/shared/components/common/PageHeader'
import { Button } from '@/shared/components/ui/button'
import { useReplay } from '@/shared/hooks/use-replay'
import { errorMessage, t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import { useSettingsMe } from '../api/queries'
import { SETTINGS_SECTIONS } from '../lib/sections'
import type { SettingsSection } from '../lib/sections'
import { AccountRow } from './AccountRow'
import { AppRow } from './AppRow'
import { DataRow } from './DataRow'
import { DayRow } from './DayRow'
import { LocationRow } from './LocationRow'
import { SettingsRow } from './SettingsRow'
import { SettingsSkeleton } from './SettingsSkeleton'
import { SettingsTabs } from './SettingsTabs'
import { WeekRow } from './WeekRow'

// Two cards of one height, side by side where each has room for its controls.
const PAIR = 'grid gap-6 xl:grid-cols-2'
const BODY = 'px-5 py-4 sm:px-8'

interface SettingsPageProps {
  /** The open tab (`?section=`), the first by default. */
  section?: SettingsSection
  /** The reminder of one prayer, under it in the day, and what holds for all five (W1.7). */
  reminderOf?: (prayer: Prayer) => ReactNode
  reminders?: ReactNode
  /** The areas (W2.1) and the habits (W4.1), each with its editor. */
  areas?: ReactNode
  habits?: ReactNode
  /** Changing the password and signing out belong to auth: the route passes them in. */
  password?: ReactNode
  onSignOut?: () => void
  signingOut?: boolean
}

/** Settings in three tabs: the day and its prayers, the areas with the habits and the week, the account and the app. */
export function SettingsPage({
  section = SETTINGS_SECTIONS[0],
  reminderOf,
  reminders,
  areas,
  habits,
  password,
  onSignOut,
  signingOut,
}: SettingsPageProps) {
  const me = useSettingsMe()
  const page = useReplay<HTMLDivElement>(
    section,
    SETTINGS_SECTIONS.indexOf(section),
  )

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
    return <SettingsSkeleton />
  }

  const settings = me.data
  const tabs = {
    day: (
      <>
        <DayRow settings={settings} reminderOf={reminderOf} />
        {/* The rows share the height, so both cards end on one line whatever each holds. */}
        <div className={cn(PAIR, 'xl:[&>section>*+*]:flex-auto')}>
          <LocationRow settings={settings} />
          <SettingsRow title={t('settings.reminders.title')}>
            {reminders}
          </SettingsRow>
        </div>
      </>
    ),
    areas: (
      <>
        <div className={PAIR}>
          <SettingsRow title={t('settings.areas.title')}>
            <div className={BODY}>{areas}</div>
          </SettingsRow>
          <WeekRow settings={settings} />
        </div>
        <SettingsRow title={t('settings.habits.title')}>
          <div className={BODY}>{habits}</div>
        </SettingsRow>
      </>
    ),
    account: (
      <>
        <div className={PAIR}>
          <AccountRow
            settings={settings}
            password={password}
            onSignOut={onSignOut}
            signingOut={signingOut}
          />
          <AppRow />
        </div>
        <DataRow />
      </>
    ),
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold sm:text-3xl">
          {t('settings.title')}
        </h1>
        <SettingsTabs current={section} />
      </div>
      <div ref={page} className="flex flex-col gap-6">
        {tabs[section]}
      </div>
    </div>
  )
}
