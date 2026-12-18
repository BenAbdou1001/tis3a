import { Check } from 'lucide-react'
import { t } from '@/shared/i18n/t'
import { duration, fullDate, hm } from '@/shared/lib/date'
import { nextPrayer, noFocusLeft } from '../lib/now'
import type { TodayView } from '../types'

const NOON = 12 * 60

interface TodayHeaderProps {
  view: TodayView
  minute: number
  name?: string
}

/** Date, greeting and the next prayer; the counts live in the cards (audit). */
export function TodayHeader({ view, minute, name }: TodayHeaderProps) {
  const next = nextPrayer(view, minute)
  const greeting = t(
    minute < NOON ? 'today.header.morning' : 'today.header.evening',
  )
  // shortcut: "every habit done" joins this once habits exist (W4.1).
  const complete = noFocusLeft(view, minute)
  return (
    <header className="flex flex-col gap-1">
      <p className="text-sm text-muted-foreground">{fullDate(view.date)}</p>
      <h1 className="text-2xl font-medium text-foreground">
        {name ? t('today.header.hello', { greeting, name }) : greeting}
      </h1>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        {next ? (
          <span>
            {t('today.header.nextPrayer', {
              prayer: t(`prayers.${next.prayer.name}`),
              time: hm(next.prayer.minute),
              left: t('today.inTime', { time: duration(next.minutesLeft) }),
            })}
          </span>
        ) : null}
        {complete ? (
          <span className="inline-flex items-center gap-1 font-medium text-success">
            <Check aria-hidden="true" className="size-3.5" />
            {t('today.header.dayComplete')}
          </span>
        ) : null}
      </p>
    </header>
  )
}
