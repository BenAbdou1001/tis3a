import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { HabitStreaks } from '@/features/habits'
import {
  INSIGHTS_PERIODS,
  InsightsPage,
  prefetchInsights,
} from '@/features/insights'

// A bad value falls back to the default (the last 30 days, or the last 14 for a custom range) instead of erroring.
const insightsSearch = z.object({
  period: z.enum(INSIGHTS_PERIODS).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
})

export const Route = createFileRoute('/_app/insights')({
  validateSearch: insightsSearch,
  loaderDeps: ({ search }) => search,
  // prefetch, not ensure: a failed load shows the page's own error with a retry.
  loader: ({ context, deps }) => prefetchInsights(context.queryClient, deps),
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
