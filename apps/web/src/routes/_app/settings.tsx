import { createFileRoute } from '@tanstack/react-router'
import { VerifyEmailBanner } from '@/features/auth'
import { HabitsSettingsList } from '@/features/habits'
import { RemindersSettings } from '@/features/reminders'
import { SettingsPage } from '@/features/settings'

export const Route = createFileRoute('/_app/settings')({
  component: SettingsRoute,
})

// The data (W6.1) slot stays empty until its feature exists.
function SettingsRoute() {
  return (
    <>
      <VerifyEmailBanner />
      <SettingsPage
        habits={<HabitsSettingsList />}
        reminders={<RemindersSettings />}
      />
    </>
  )
}
