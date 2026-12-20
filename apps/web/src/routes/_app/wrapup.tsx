import { createFileRoute } from '@tanstack/react-router'
import { PlanForm } from '@/features/plans'
import { WrapUpPage, prefetchWrapUp } from '@/features/wrapup'

export const Route = createFileRoute('/_app/wrapup')({
  // prefetch, not ensure: a failed load shows the page's own error with a retry.
  loader: ({ context }) => prefetchWrapUp(context.queryClient),
  component: WrapUpRoute,
})

function WrapUpRoute() {
  return (
    <WrapUpPage
      nextWeek={({ weekStart, ...rest }) => (
        <PlanForm mode="next" weekStart={weekStart} {...rest} />
      )}
    />
  )
}
