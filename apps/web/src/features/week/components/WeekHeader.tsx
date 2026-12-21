import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { dayMonth } from '@/shared/lib/date'
import { weekNumber } from '@/shared/lib/week'

interface WeekHeaderProps {
  weekStart: string
  /** The last day: 6 days on, fewer for the short week before a week-start change. */
  weekEnd: string
  isCurrent: boolean
  previous: string
  /** `null` past the last week the API serves (the next plannable one). */
  next: string | null
}

/** "‹ الأسبوع 27 · 30 يونيو – 6 يوليو ›" + "هذا الأسبوع" when another week is shown. Links only: browsing never writes. */
export function WeekHeader({
  weekStart,
  weekEnd,
  isCurrent,
  previous,
  next,
}: WeekHeaderProps) {
  const label = t('week.header.label', {
    number: weekNumber(weekStart),
    from: dayMonth(weekStart),
    to: dayMonth(weekEnd),
  })
  return (
    <header className="flex flex-col gap-2">
      <h1 className="text-[28px] leading-9 font-medium">{t('week.title')}</h1>
      <nav aria-label={label} className="flex flex-wrap items-center gap-2">
        <Button
          asChild
          variant="outline"
          size="icon"
          className="size-11 rounded-full"
        >
          <Link
            to="/week"
            search={{ week: previous }}
            aria-label={t('week.header.previous')}
          >
            <ChevronLeft aria-hidden="true" className="rtl:rotate-180" />
          </Link>
        </Button>
        <span className="min-w-0 flex-1 text-center text-sm font-medium sm:min-w-44 sm:flex-none">
          {label}
        </span>
        {next !== null ? (
          <Button
            asChild
            variant="outline"
            size="icon"
            className="size-11 rounded-full"
          >
            <Link
              to="/week"
              search={{ week: next }}
              aria-label={t('week.header.next')}
            >
              <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
            </Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            size="icon"
            className="size-11 rounded-full"
            disabled
            aria-label={t('week.header.next')}
          >
            <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
          </Button>
        )}
        {isCurrent ? null : (
          <Button asChild variant="outline" className="min-h-11">
            <Link to="/week" search={{}}>
              {t('week.header.current')}
            </Link>
          </Button>
        )}
      </nav>
    </header>
  )
}
