import { createFileRoute } from '@tanstack/react-router'
import { HabitsSettingsList, habitsListOptions } from '@/features/habits'
import {
  PlanWeekPage,
  PlanWeekSkeleton,
  prefetchPlanWeek,
} from '@/features/plans'
import { prefetchTimer } from '@/features/sessions'
import { loadPage } from '@/shared/lib/load-page'
import { pageHead } from '@/shared/lib/head'

export const Route = createFileRoute('/_app/plan')({
  head: pageHead('plans.page.title'),
  // Every query of the page: its skeleton stays until all of it can show.
  loader: ({ context: { queryClient } }) =>
    loadPage(
      prefetchPlanWeek(queryClient),
      prefetchTimer(queryClient),
      queryClient.ensureQueryData(habitsListOptions()),
    ),
  pendingComponent: PlanWeekSkeleton,
  component: PlanRoute,
})

function PlanRoute() {
  return (
    <PlanWeekPage habits={(guided) => <HabitsSettingsList ideas={guided} />} />
  )
}
