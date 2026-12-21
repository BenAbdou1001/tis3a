import { useId } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import type { PrayerPreview } from '../types'

const ROWS = 5

/** Today's five times in one card, side by side: pending skeletons, an error with retry, or the times. */
export function PrayerTimes({
  preview,
  date,
}: {
  preview: UseQueryResult<PrayerPreview>
  /** Today in the city, as a full date. */
  date: string
}) {
  const titleId = useId()
  let body
  if (preview.isError) {
    body = (
      <div role="alert" className="flex flex-col items-start gap-2 p-5 pt-0">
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
  } else if (!preview.data) {
    body = (
      <div className="grid grid-cols-5 gap-2 p-5 pt-0">
        <output className="sr-only">{t('common.pending')}</output>
        {Array.from({ length: ROWS }, (_, index) => (
          <Skeleton key={index} aria-hidden="true" className="h-16 w-full" />
        ))}
      </div>
    )
  } else {
    body = (
      <ul
        aria-labelledby={titleId}
        className="m-0 grid list-none grid-cols-5 border-t p-0"
      >
        {preview.data.rows.map(({ prayer, time }) => (
          <li
            key={prayer}
            className="flex flex-col items-center gap-1 px-1 py-4 not-first:border-s sm:py-5"
          >
            <span className="text-xs text-muted-foreground sm:text-sm">
              {t(`prayers.${prayer}`)}
            </span>
            <span className="font-num text-base sm:text-2xl">{time}</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-2xl border bg-card text-card-foreground"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5 pt-5">
        <h2 id={titleId} className="text-base font-medium">
          {t('onboarding.location.timesLabel')}
        </h2>
        <p className="text-sm text-muted-foreground">{date}</p>
      </div>
      {body}
    </section>
  )
}
