import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import type { PrayerRow } from '../types'

const ROWS = 5

/** Today's five times side by side, a row of the location card: skeletons while loading, the catalogue message with a retry on failure, then the times. */
export function PrayerTimesList({
  times,
}: {
  times: UseQueryResult<PrayerRow[]>
}) {
  if (times.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2 px-5 py-4">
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
      <div className="grid grid-cols-5 gap-2 px-5 py-4">
        <output className="sr-only">{t('common.pending')}</output>
        {Array.from({ length: ROWS }, (_, index) => (
          <Skeleton key={index} aria-hidden="true" className="h-14 w-full" />
        ))}
      </div>
    )
  }
  return (
    <ul
      aria-label={t('settings.location.today')}
      className="m-0 grid list-none grid-cols-5 p-0"
    >
      {times.data.map(({ prayer, time }) => (
        <li
          key={prayer}
          className="flex flex-col items-center gap-1 px-1 py-4 not-first:border-s"
        >
          <span className="text-xs text-muted-foreground sm:text-sm">
            {t(`prayers.${prayer}`)}
          </span>
          <span className="font-num text-base sm:text-xl">{time}</span>
        </li>
      ))}
    </ul>
  )
}
