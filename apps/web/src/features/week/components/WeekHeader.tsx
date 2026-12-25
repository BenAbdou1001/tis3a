import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { dayRange } from '@/shared/lib/date'
import { weekNumber } from '@/shared/lib/week'

interface WeekHeaderProps {
  weekStart: string
  /** The last day: 6 days on, fewer for the short week before a week-start change. */
  weekEnd: string
  isCurrent: boolean
  isPast: boolean
  /** The first day of this week: without it the way back could open the next one. */
  current: string
  previous: string
  /** `null` past the last week the API serves (the next plannable one). */
  next: string | null
}

/** The week and its dates, and the weeks beside it. Links only: browsing never writes. */
export function WeekHeader({
  weekStart,
  weekEnd,
  isCurrent,
  isPast,
  current,
  previous,
  next,
}: WeekHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="text-[28px] leading-10 font-medium">
          {isCurrent
            ? t('week.header.current')
            : isPast
              ? t('week.header.number', { number: weekNumber(weekStart) })
              : t('week.header.next')}
        </h1>
        <p className="flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground">
          {dayRange(weekStart, weekEnd)}
          {isCurrent ? null : (
            <Link
              to="/week"
              search={{ week: current }}
              className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
            >
              {t('week.header.back')}
            </Link>
          )}
        </p>
      </div>
      <nav aria-label={t('week.title')} className="flex shrink-0 gap-2">
        <Step week={previous} label={t('week.header.previous')}>
          <ChevronLeft aria-hidden="true" className="rtl:rotate-180" />
        </Step>
        <Step week={next} label={t('week.header.next')}>
          <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
        </Step>
      </nav>
    </header>
  )
}

function Step({
  week,
  label,
  children,
}: {
  week: string | null
  label: string
  children: ReactNode
}) {
  const look = {
    variant: 'ghost',
    size: 'icon',
    className: 'size-11 rounded-full bg-card',
    'aria-label': label,
  } as const
  return week === null ? (
    <Button {...look} disabled>
      {children}
    </Button>
  ) : (
    <Button {...look} asChild>
      <Link to="/week" search={{ week }}>
        {children}
      </Link>
    </Button>
  )
}
