import { createFileRoute } from '@tanstack/react-router'
import { VerifyEmailBanner, useAccount } from '@/features/auth'
import { HabitsSettingsList } from '@/features/habits'
import { RemindersSettings } from '@/features/reminders'
import { SettingsPage } from '@/features/settings'

export const Route = createFileRoute('/_app/settings')({
  component: SettingsRoute,
})

function SettingsRoute() {
  const account = useAccount()
  return (
    <>
      <VerifyEmailBanner />
      <SettingsPage
        habits={<HabitsSettingsList />}
        reminders={<RemindersSettings />}
        onSignOut={account?.onSignOut}
        signingOut={account?.signingOut}
      />
    </>
  )
}
