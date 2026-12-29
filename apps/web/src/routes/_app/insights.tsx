import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { HabitStreaks, prefetchHabitStreaks } from '@/features/habits'
import {
  INSIGHTS_PERIODS,
  InsightsPage,
  InsightsPageSkeleton,
  prefetchInsights,
} from '@/features/insights'
import { prefetchTimer } from '@/features/sessions'
import { loadPage } from '@/shared/lib/load-page'
import { pageHead } from '@/shared/lib/head'

// A bad value falls back to the default (the last 30 days, or the last 14 for a custom range) instead of erroring.
const insightsSearch = z.object({
  period: z.enum(INSIGHTS_PERIODS).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
})

export const Route = createFileRoute('/_app/insights')({
  head: pageHead('shell.nav.insights'),
  validateSearch: insightsSearch,
  loaderDeps: ({ search }) => search,
  // Every query of the page: its skeleton stays until all of it can show.
  loader: ({ context: { queryClient }, deps, cause }) => {
    const page = loadPage(
      prefetchInsights(queryClient, deps),
      prefetchHabitStreaks(queryClient),
      prefetchTimer(queryClient),
    )
    // Another period: the page stays, with its header, and only its figures load.
    return cause === 'stay' ? undefined : page
  },
  pendingComponent: InsightsPageSkeleton,
  component: InsightsRoute,
})

function InsightsRoute() {
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  return (
    <InsightsPage
      search={search}
      onSearchChange={(next) => void navigate({ search: next })}
      habits={(range, records) => (
        <HabitStreaks range={range} records={records} />
      )}
    />
  )
}
