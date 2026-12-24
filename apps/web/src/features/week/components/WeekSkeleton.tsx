import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { RingSkeleton } from '@/shared/components/common/RingSkeleton'
import { RowsSkeleton } from '@/shared/components/common/RowsSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'

/** The week while it loads: its title, tabs, ring and calendar where they will stand. */
export function WeekSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="flex flex-col gap-6 pb-10"
    >
      <div className="flex min-h-16 items-center justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="size-11 rounded-full" />
        </div>
      </div>
      <div className="flex flex-col">
        <div className="flex">
          <div className="flex min-h-12 items-center rounded-t-[20px] bg-card px-4 lg:min-h-20 lg:px-6">
            <Skeleton className="h-5 w-24" />
          </div>
          {['w-20', 'w-24', 'w-16'].map((width) => (
            <div
              key={width}
              className="flex min-h-12 items-center px-4 max-sm:hidden lg:min-h-20 lg:px-6"
            >
              <Skeleton className={`h-5 ${width}`} />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 justify-items-center gap-8 rounded-[24px] rounded-ss-none bg-card px-5 py-7 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12 lg:rounded-[28px] lg:rounded-ss-none lg:p-10 xl:grid-cols-[360px_minmax(0,1fr)] xl:gap-18">
          <RingSkeleton className="size-61 lg:size-75 xl:size-90" />
          <div className="flex w-full flex-col gap-8">
            <div className="flex flex-col gap-4 max-lg:items-center">
              <Skeleton className="h-10 w-56" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <RowsSkeleton />
          </div>
        </div>
      </div>
      <div className="rounded-[24px] bg-card p-5 lg:px-7 lg:py-6">
        <div className="wave flex flex-col">
          {Array.from({ length: 7 }, (_, day) => (
            <div
              key={day}
              className="grid min-h-16 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 not-first:border-t lg:min-h-26 lg:grid-cols-[7rem_repeat(5,minmax(0,1fr))]"
            >
              <Skeleton className="h-4 w-16" />
              {Array.from({ length: 5 }, (_, prayer) => (
                <Skeleton
                  key={prayer}
                  className="h-10 rounded-[14px] not-nth-2:max-lg:hidden lg:h-20"
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <CardSkeleton className="rounded-[24px] border-0" />
    </output>
  )
}
