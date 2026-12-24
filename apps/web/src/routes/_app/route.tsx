import { createFileRoute } from '@tanstack/react-router'
import { AppLayout, AppPending, AppTour } from '@/features/app-shell'
import {
  requireOnboardedUser,
  useAccount,
  useLocaleSync,
} from '@/features/auth'
import { ReminderBanner } from '@/features/reminders'
import { FinishPromptDialog, TopBarTimer } from '@/features/sessions'
import { QuickAddDialog } from '@/features/tasks'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'
import { ssrWhenSessionKnown } from '@/shared/lib/session-on-server'

export const Route = createFileRoute('/_app')({
  ssr: () => ssrWhenSessionKnown(),
  beforeLoad: ({ context, location }) =>
    requireOnboardedUser(context.queryClient, location.href),
  component: AppRoute,
  pendingComponent: AppPending,
  errorComponent: ErrorBoundary,
})

function AppRoute() {
  useLocaleSync()
  return (
    <>
      <AppLayout
        account={useAccount()}
        timer={<TopBarTimer />}
        banner={<ReminderBanner />}
      />
      <QuickAddDialog />
      <FinishPromptDialog />
      <AppTour />
    </>
  )
}
