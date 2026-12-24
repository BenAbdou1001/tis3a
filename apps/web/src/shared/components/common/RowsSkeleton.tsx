import { Skeleton } from '@/shared/components/ui/skeleton'
import { cn } from '@/shared/lib/utils'

/** Names are never equally long. */
const WIDTHS = ['w-1/2', 'w-1/3', 'w-2/5']

/** A list while it loads: a mark, a name and a short figure on each row. */
export function RowsSkeleton({
  rows = 3,
  className,
}: {
  rows?: number
  className?: string
}) {
  return (
    <div aria-hidden="true" className={cn('wave flex flex-col', className)}>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex min-h-14 items-center gap-3">
          <Skeleton className="size-5 shrink-0 rounded-full" />
          <Skeleton className={cn('h-4', WIDTHS[index % WIDTHS.length])} />
          <Skeleton className="ms-auto h-4 w-12" />
        </div>
      ))}
    </div>
  )
}
