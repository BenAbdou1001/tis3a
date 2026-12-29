import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AreasSettingsList, areasListOptions } from '@/features/areas'
import { ChangePassword, VerifyEmailBanner, useAccount } from '@/features/auth'
import { HabitsSettingsList, habitsListOptions } from '@/features/habits'
import {
  PrayerReminder,
  RemindersSettings,
  reminderSettingsOptions,
} from '@/features/reminders'
import { prefetchTimer } from '@/features/sessions'
import {
  SETTINGS_SECTIONS,
  SettingsPage,
  SettingsSkeleton,
  prefetchSettings,
} from '@/features/settings'
import { loadPage } from '@/shared/lib/load-page'
import { pageHead } from '@/shared/lib/head'

// A bad `?section=` falls back to the first tab instead of erroring.
const settingsSearch = z.object({
  section: z.enum(SETTINGS_SECTIONS).optional().catch(undefined),
})

export const Route = createFileRoute('/_app/settings')({
  head: pageHead('settings.title'),
  validateSearch: settingsSearch,
  // Every query of the three tabs: the skeleton stays until all of it can show, and a tab opens at once.
  loader: ({ context: { queryClient } }) =>
    loadPage(
      prefetchSettings(queryClient),
      prefetchTimer(queryClient),
      queryClient.ensureQueryData(reminderSettingsOptions()),
      queryClient.ensureQueryData(areasListOptions()),
      queryClient.ensureQueryData(habitsListOptions()),
    ),
  pendingComponent: SettingsSkeleton,
  component: SettingsRoute,
})

function SettingsRoute() {
  const { section } = Route.useSearch()
  const account = useAccount()
  return (
    <>
      <VerifyEmailBanner />
      <SettingsPage
        section={section}
        reminderOf={(prayer) => <PrayerReminder prayer={prayer} />}
        reminders={<RemindersSettings />}
        areas={<AreasSettingsList />}
        habits={<HabitsSettingsList />}
        password={<ChangePassword />}
        onSignOut={account?.onSignOut}
        signingOut={account?.signingOut}
      />
    </>
  )
}
