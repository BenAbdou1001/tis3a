import { createFileRoute } from '@tanstack/react-router'
import { PlaceholderPage } from '@/features/app-shell'
import { VerifyEmailBanner } from '@/features/auth'

export const Route = createFileRoute('/_app/settings')({
  component: SettingsRoute,
})

// W1.5 replaces the placeholder with the settings page; the banner stays above it.
function SettingsRoute() {
  return (
    <>
      <VerifyEmailBanner />
      <PlaceholderPage page="settings" />
    </>
  )
}
