import { Skeleton } from '@/shared/components/ui/skeleton'
import { PlanFormSkeleton } from './PlanFormSkeleton'

/** "خطّط أسبوعك" while it loads: its title and the plan. */
export function PlanWeekSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
      <PlanFormSkeleton />
    </div>
  )
}
