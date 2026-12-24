import { Skeleton } from '@/shared/components/ui/skeleton'
import { cn } from '@/shared/lib/utils'
import { RowsSkeleton } from './RowsSkeleton'

/** A card while it loads: its own surface, a title and rows. */
export function CardSkeleton({
  rows,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6',
        className,
      )}
    >
      <Skeleton className="h-5 w-32" />
      <RowsSkeleton rows={rows} />
    </div>
  )
}
