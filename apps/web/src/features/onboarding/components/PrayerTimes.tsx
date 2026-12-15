import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import type { PrayerPreview } from '../types'

const ROWS = 5

/** The five times of today as a list: pending skeletons, an error with retry, or the times. */
export function PrayerTimes({
  preview,
}: {
  preview: UseQueryResult<PrayerPreview>
}) {
  if (preview.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-sm text-destructive">
          {t('onboarding.location.timesFailed')} {errorMessage(preview.error)}
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          onClick={() => void preview.refetch()}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  if (!preview.data) {
    return (
      <div className="flex flex-col gap-2">
        <output className="sr-only">{t('common.pending')}</output>
        {Array.from({ length: ROWS }, (_, index) => (
          <Skeleton key={index} aria-hidden="true" className="h-11 w-full" />
        ))}
      </div>
    )
  }
  return (
    <ul
      aria-label={t('onboarding.location.timesLabel')}
      className="m-0 flex list-none flex-col gap-2 p-0"
    >
      {preview.data.rows.map(({ prayer, time }) => (
        <li
          key={prayer}
          className="flex min-h-11 items-center justify-between rounded-lg border bg-card px-4 text-card-foreground"
        >
          <span className="text-sm text-muted-foreground">
            {t(`prayers.${prayer}`)}
          </span>
          <span className="font-num text-lg">{time}</span>
        </li>
      ))}
    </ul>
  )
}
