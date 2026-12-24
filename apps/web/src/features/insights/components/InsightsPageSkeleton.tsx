import { Skeleton } from '@/shared/components/ui/skeleton'
import { InsightsSkeleton } from './InsightsSkeleton'

/** The whole page while it opens: the title and the periods, then the figures. */
export function InsightsPageSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4.5 lg:gap-7">
      <div className="flex flex-col gap-3.5 lg:min-h-16 lg:flex-row lg:items-center lg:justify-between">
        <Skeleton className="my-1 h-8 w-32" />
        <Skeleton className="h-13 rounded-full lg:w-105" />
      </div>
      <InsightsSkeleton />
    </div>
  )
}
