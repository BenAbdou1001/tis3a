import { createFileRoute } from '@tanstack/react-router'
import { HabitsSettingsList, habitsListOptions } from '@/features/habits'
import { PlanForm, prefetchPlanForm } from '@/features/plans'
import { prefetchTimer } from '@/features/sessions'
import { WrapUpPage, WrapUpSkeleton, prefetchWrapUp } from '@/features/wrapup'
import { loadPage } from '@/shared/lib/load-page'
import { pageHead } from '@/shared/lib/head'

export const Route = createFileRoute('/_app/wrapup')({
  head: pageHead('wrapup.title.now'),
  // Every query of the page: its skeleton stays until all of it can show.
  loader: ({ context: { queryClient } }) =>
    loadPage(
      prefetchWrapUp(queryClient).then((nextWeek) =>
        prefetchPlanForm(queryClient, nextWeek),
      ),
      prefetchTimer(queryClient),
      queryClient.ensureQueryData(habitsListOptions()),
    ),
  pendingComponent: WrapUpSkeleton,
  component: WrapUpRoute,
})

function WrapUpRoute() {
  return (
    <WrapUpPage
      nextWeek={({ weekStart, ...rest }) => (
        <PlanForm
          mode="next"
          weekStart={weekStart}
          habits={<HabitsSettingsList />}
          {...rest}
        />
      )}
    />
  )
}
