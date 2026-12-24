import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'

/** The wrap-up while it loads: its title, its steps and the first cards. */
export function WrapUpSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="mx-auto flex w-full max-w-[720px] flex-col gap-6"
    >
      <Skeleton className="h-14 w-64" />
      <Skeleton className="h-11 w-full rounded-full" />
      <CardSkeleton />
      <CardSkeleton rows={2} />
    </output>
  )
}
