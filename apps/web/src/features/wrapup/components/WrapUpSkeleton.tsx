import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { t } from '@/shared/i18n/t'

/** The wrap-up while it loads: its title and its card. */
export function WrapUpSkeleton() {
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="flex w-full flex-col gap-6"
    >
      <Skeleton className="h-14 w-64" />
      <CardSkeleton rows={6} />
    </output>
  )
}
