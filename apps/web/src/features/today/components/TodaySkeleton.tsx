import { PRAYERS } from '@tis3a/contracts'
import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { RingSkeleton } from '@/shared/components/common/RingSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'
import { DAY, GRID, REST, TOP } from '../lib/layout'

/** The page while it loads: the timer, the day and the cards where they will stand. */
export function TodaySkeleton() {
  return (
    <output aria-busy="true" aria-label={t('common.pending')} className={GRID}>
      <div className={TOP}>
        <div className="@container flex flex-1 flex-col gap-2 rounded-2xl border bg-card p-3">
          <div className="flex flex-1 flex-col items-center gap-4 rounded-xl bg-background p-4 @sm:flex-row @2xl:min-h-64 @2xl:justify-center @2xl:gap-12 @2xl:py-6">
            <RingSkeleton className="size-36 shrink-0 @2xl:size-52" />
            <div className="flex flex-1 flex-col gap-4 self-stretch @sm:justify-center @2xl:min-w-64 @2xl:flex-none">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-36" />
              <div className="flex gap-2">
                <Skeleton className="h-11 w-24 rounded-full" />
                <Skeleton className="h-11 w-24 rounded-full" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 @xs:grid-cols-2 @2xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-14 rounded-xl @2xl:h-20" />
            ))}
          </div>
        </div>
      </div>
      <div className={DAY}>
        <div className="flex flex-1 flex-col gap-4 rounded-2xl border bg-card p-6">
          <Skeleton className="h-5 w-24" />
          <div className="wave flex flex-1 flex-col justify-between gap-3">
            {PRAYERS.map((prayer) => (
              <div key={prayer} className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-2 rounded-full" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="ms-auto h-4 w-10" />
                </div>
                <Skeleton className="h-11 rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={REST}>
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </output>
  )
}
