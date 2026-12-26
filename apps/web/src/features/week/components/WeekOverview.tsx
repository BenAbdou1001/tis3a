import { Link } from '@tanstack/react-router'
import { Pencil, SlidersHorizontal } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { PointsRing } from '@/shared/components/common/PointsRing'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import { weekRing } from '@/shared/lib/ring'
import { cn } from '@/shared/lib/utils'
import { weekOutlook } from '../lib/outlook'
import type { WeekArea, WeekClock, WeekView } from '../types'

interface WeekOverviewProps {
  view: WeekView
  clock: WeekClock
  /** The area in view; `undefined`: the whole week. */
  area: WeekArea | undefined
  /** Mounted in the place of what held the focus. */
  takesFocus: boolean
  /** The guide begins: the points come in one by one. */
  arrives: boolean
  /** The wrap-up is asked for: it holds the one loud button. */
  isWrapUpDue: boolean
  /** The first day of next week, when only that one is planned. */
  plannedNext?: string
  /** The start button; `null` where nothing can be started. */
  start: ReactNode
  /** Absent where the week cannot be rebalanced. */
  onRebalance?: () => void
  /** Absent outside an area. */
  onEditArea?: () => void
  /** The goal or the tasks. */
  children: ReactNode
}

/** The nine points beside what is left, how to reach it and what to do. */
export function WeekOverview({
  view,
  clock,
  area,
  takesFocus,
  arrives,
  isWrapUpDue,
  plannedNext,
  start,
  onRebalance,
  onEditArea,
  children,
}: WeekOverviewProps) {
  const { title, text } = weekOutlook(view, area?.id ?? null, clock)
  const heading = useRef<HTMLHeadingElement>(null)
  const focusFirst = useRef(takesFocus)
  useEffect(() => {
    if (focusFirst.current) {
      heading.current?.focus()
    }
  }, [])
  const total = duration(view.targetMinutes)
  const done = duration(view.loggedMinutes)
  const rebalance = (className: string, guide: string) =>
    onRebalance ? (
      <Button
        variant="ghost"
        data-guide={guide}
        className={cn(
          'min-h-12 rounded-full px-6 has-[>svg]:px-6',
          area ? 'bg-card' : 'bg-background',
          className,
        )}
        onClick={onRebalance}
      >
        <SlidersHorizontal aria-hidden="true" />
        {t('week.rebalance')}
      </Button>
    ) : null
  const history = (className: string) => (
    <History view={view} className={className} />
  )
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[360px_minmax(0,1fr)] xl:gap-18">
      <div className="flex flex-col items-center gap-3">
        <PointsRing
          points={weekRing(view.areas, area?.id ?? null)}
          label={t('week.ring.label', { done, total })}
          arrives={arrives}
          className="w-61 lg:w-75 xl:w-90"
        >
          <span className="text-4xl font-medium xl:text-[50px] xl:leading-14">
            {done}
          </span>
          <span className="text-sm text-muted-foreground lg:text-[17px]">
            {t('week.ring.of', { total })}
          </span>
        </PointsRing>
        {/* Beside "start" on phones, under the ring from `lg` on. */}
        {rebalance('mt-3 hidden lg:inline-flex', 'rebalance')}
        {history('hidden lg:block')}
      </div>
      <div className="flex min-w-0 flex-col gap-8">
        <div className="flex flex-wrap items-start justify-center gap-x-6 gap-y-5 lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5 text-center lg:flex-1 lg:text-start">
            <h2
              ref={heading}
              tabIndex={-1}
              className="scroll-mt-24 text-[32px] leading-11 font-medium outline-none xl:text-[42px] xl:leading-14"
            >
              {title}
            </h2>
            {text ? <p className="text-base text-balance">{text}</p> : null}
            {view.plan ? null : (
              <NoPlan
                view={view}
                isQuiet={isWrapUpDue}
                plannedNext={plannedNext}
              />
            )}
          </div>
          <div className="flex w-full flex-wrap items-center justify-center gap-2 lg:w-auto lg:pt-1">
            {area && onEditArea ? (
              <Button
                variant="ghost"
                size="icon"
                className="size-12 rounded-full text-muted-foreground"
                aria-label={t('week.editArea', { area: area.name })}
                onClick={onEditArea}
              >
                <Pencil aria-hidden="true" />
              </Button>
            ) : null}
            {start}
            {rebalance('max-sm:flex-1 lg:hidden', 'rebalance-phone')}
          </div>
          {history('w-full text-center lg:hidden')}
        </div>
        {children}
      </div>
    </div>
  )
}

/** The last change of the points: "الإثنين: العمل 5←4، الأسرة 0←1". */
function History({ view, className }: { view: WeekView; className: string }) {
  const last = view.plan?.rebalances.at(-1)
  return last ? (
    <p className={cn('text-sm text-muted-foreground', className)}>
      {t('week.history', {
        day: weekdayName(last.effectiveDate),
        changes: last.changes
          .map(({ name, before, after }) =>
            t('week.change', { area: name, before, after }),
          )
          .join(t('common.listSeparator')),
      })}
    </p>
  ) : null
}

function NoPlan({
  view,
  isQuiet,
  plannedNext,
}: {
  view: WeekView
  isQuiet: boolean
  plannedNext?: string
}) {
  if (plannedNext) {
    return (
      <div className="flex flex-col items-center gap-4 lg:items-start">
        <p>{t('week.noPlan.ahead', { day: weekdayName(plannedNext) })}</p>
        <Button
          asChild
          variant="outline"
          className="min-h-12 rounded-full px-6 text-base"
        >
          <Link to="/week" search={{ week: plannedNext }}>
            {t('week.noPlan.open')}
          </Link>
        </Button>
      </div>
    )
  }
  return (
    <div className="flex flex-col items-center gap-4 lg:items-start">
      <p>
        {t(
          view.isCurrent
            ? 'week.noPlan.now'
            : view.isPast
              ? 'week.noPlan.past'
              : 'week.noPlan.next',
        )}
      </p>
      {view.isCurrent ? (
        <Button
          asChild
          variant={isQuiet ? 'outline' : 'default'}
          className="min-h-12 rounded-full px-6 text-base"
        >
          <Link to="/plan">{t('week.noPlan.action')}</Link>
        </Button>
      ) : null}
    </div>
  )
}
