import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AreasSettingsList } from '@/features/areas'
import { VerifyEmailBanner, useAccount } from '@/features/auth'
import { HabitsSettingsList } from '@/features/habits'
import { PrayerReminder, RemindersSettings } from '@/features/reminders'
import { SETTINGS_SECTIONS, SettingsPage } from '@/features/settings'

// A bad `?section=` falls back to the first tab instead of erroring.
const settingsSearch = z.object({
  section: z.enum(SETTINGS_SECTIONS).optional().catch(undefined),
})

export const Route = createFileRoute('/_app/settings')({
  validateSearch: settingsSearch,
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
        onSignOut={account?.onSignOut}
        signingOut={account?.signingOut}
      />
    </>
  )
}
