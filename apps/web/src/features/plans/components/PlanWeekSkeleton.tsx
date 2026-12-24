import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'

/** "خطّط أسبوعك" while it loads: its title and the form. */
export function PlanWeekSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="mx-auto flex w-full max-w-2xl flex-col gap-6"
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-5 w-80 max-w-full" />
      <CardSkeleton rows={1} />
      <CardSkeleton rows={4} />
    </output>
  )
}
