import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { RingSkeleton } from '@/shared/components/common/RingSkeleton'
import { RowsSkeleton } from '@/shared/components/common/RowsSkeleton'
import { t } from '@/shared/i18n/t'

/** The plan while it loads: the ring, the areas and the calendar where they will stand. */
export function PlanFormSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="flex flex-col gap-6"
    >
      <div className="grid grid-cols-1 items-center justify-items-center gap-8 rounded-[24px] bg-card p-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12 lg:rounded-[28px] lg:p-10 xl:grid-cols-[344px_minmax(0,1fr)] xl:gap-16">
        <RingSkeleton className="size-61 lg:size-75 xl:size-86" />
        <div className="w-full">
          <RowsSkeleton rows={4} />
        </div>
      </div>
      <CardSkeleton rows={6} className="rounded-[24px] border-0" />
    </output>
  )
}
