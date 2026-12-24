import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { RowsSkeleton } from '@/shared/components/common/RowsSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'

/** The figures of a period while they load: the row of cards, the open one with what stands behind it, and the habits. */
export function InsightsSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="flex flex-col gap-3.5 lg:gap-5"
    >
      <div className="flex gap-2 overflow-hidden py-1.5 lg:gap-3 lg:p-0">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton
            key={index}
            className="h-11 w-28 shrink-0 rounded-full lg:h-23 lg:flex-1 lg:rounded-[22px]"
          />
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,392px)_minmax(0,1fr)] lg:gap-5">
        <div className="flex min-h-109 flex-col gap-6 rounded-[28px] bg-card p-6 lg:min-h-138 lg:rounded-[32px] lg:p-8">
          <Skeleton className="h-6 w-32" />
          <div className="wave flex flex-1 items-end gap-3">
            {['h-2/5', 'h-3/5', 'h-1/2', 'h-4/5', 'h-3/4', 'h-full'].map(
              (height) => (
                <Skeleton key={height} className={`flex-1 ${height}`} />
              ),
            )}
          </div>
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="flex min-h-109 flex-col gap-6 rounded-[24px] bg-card p-5 lg:min-h-138 lg:rounded-[32px] lg:px-10 lg:py-8">
          <Skeleton className="h-6 w-44" />
          <RowsSkeleton rows={6} />
        </div>
      </div>
      <CardSkeleton
        rows={4}
        className="mt-4 rounded-[28px] border-0 lg:mt-9 lg:px-12 lg:py-11"
      />
    </output>
  )
}
