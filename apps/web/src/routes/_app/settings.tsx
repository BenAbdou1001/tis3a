import { createFileRoute } from '@tanstack/react-router'
import { VerifyEmailBanner } from '@/features/auth'
import { SettingsPage } from '@/features/settings'

export const Route = createFileRoute('/_app/settings')({
  component: SettingsRoute,
})

// The reminders (W1.7), habits (W4.1) and data (W6.1) slots stay empty until their features exist.
function SettingsRoute() {
  return (
    <>
      <VerifyEmailBanner />
      <SettingsPage />
    </>
  )
}
