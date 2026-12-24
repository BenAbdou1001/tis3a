import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'

/** Settings while it loads: its title, its tabs and the cards of a tab. */
export function SettingsSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-9 w-36" />
        <Skeleton className="h-13 w-full rounded-full sm:w-105" />
      </div>
      <CardSkeleton rows={4} className="rounded-3xl sm:px-8" />
      <div className="grid gap-6 xl:grid-cols-2">
        <CardSkeleton className="rounded-3xl sm:px-8" />
        <CardSkeleton className="rounded-3xl sm:px-8" />
      </div>
    </output>
  )
}
