import { createFileRoute } from '@tanstack/react-router'
import {
  PlanWeekPage,
  PlanWeekSkeleton,
  prefetchPlanWeek,
} from '@/features/plans'
import { prefetchTimer } from '@/features/sessions'
import { loadPage } from '@/shared/lib/load-page'

export const Route = createFileRoute('/_app/plan')({
  // Every query of the page: its skeleton stays until all of it can show.
  loader: ({ context: { queryClient } }) =>
    loadPage(prefetchPlanWeek(queryClient), prefetchTimer(queryClient)),
  pendingComponent: PlanWeekSkeleton,
  component: PlanWeekPage,
})
