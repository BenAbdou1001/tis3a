import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import type { PrayerRow } from '../types'

const ROWS = 5

/** Today's five times: skeletons while loading, the catalogue message with a retry on failure, then the times. */
export function PrayerTimesList({
  times,
}: {
  times: UseQueryResult<PrayerRow[]>
}) {
  if (times.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-sm text-destructive">
          {t('settings.location.timesFailed')} {errorMessage(times.error)}
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => void times.refetch()}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  if (!times.data) {
    return (
      <div className="flex flex-col gap-2">
        <output className="sr-only">{t('common.pending')}</output>
        {Array.from({ length: ROWS }, (_, index) => (
          <Skeleton key={index} aria-hidden="true" className="h-8 w-full" />
        ))}
      </div>
    )
  }
  return (
    <ul
      aria-label={t('settings.location.today')}
      className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-sm"
    >
      {times.data.map(({ prayer, time }) => (
        <li key={prayer} className="whitespace-nowrap">
          <span className="text-muted-foreground">
            {t(`prayers.${prayer}`)}
          </span>{' '}
          <span className="font-num">{time}</span>
        </li>
      ))}
    </ul>
  )
}
