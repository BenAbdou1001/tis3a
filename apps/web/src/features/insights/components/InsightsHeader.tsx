import type { Weekday } from '@tis3a/contracts'
import { CalendarDays } from 'lucide-react'
import { Segmented } from '@/shared/components/common/Segmented'
import { Button } from '@/shared/components/ui/button'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from '@/shared/components/ui/popover'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { t } from '@/shared/i18n/t'
import { MAX_RANGE_DAYS, rangeText } from '../lib/range'
import { INSIGHTS_PERIODS } from '../types'
import type { InsightsPeriod, InsightsRange, InsightsSearch } from '../types'
import { CustomRange } from './CustomRange'

interface InsightsHeaderProps {
  search: InsightsSearch
  onSearchChange: (search: InsightsSearch) => void
  /** Known once the user's today has loaded. */
  range: InsightsRange | null
  today: string | undefined
  weekStartDow: Weekday
  /** The URL asks for more than the API serves. */
  tooLong: boolean
  /** The figures are on their way, and with them the first day on record. */
  loading: boolean
  /** Choosing the dates of a custom period. */
  picking: boolean
  onPickingChange: (picking: boolean) => void
}

/** The title, the dates in view and the one period control of the page. */
export function InsightsHeader({
  search,
  onSearchChange,
  range,
  today,
  weekStartDow,
  tooLong,
  loading,
  picking,
  onPickingChange,
}: InsightsHeaderProps) {
  const isDesktop = useIsDesktop()
  const period = search.period ?? 'month'
  const dates = range ? rangeText(range) : ''
  const picker =
    range && today ? (
      <CustomRange
        range={range}
        today={today}
        weekStartDow={weekStartDow}
        onApply={(next) => {
          onPickingChange(false)
          onSearchChange({ period: 'custom', ...next })
        }}
      />
    ) : null
  return (
    <Popover open={picking && isDesktop} onOpenChange={onPickingChange}>
      <header className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 lg:flex-col lg:items-start lg:gap-y-0.5">
          <h1 className="text-[28px] leading-10 font-medium">
            {t('insights.title')}
          </h1>
          {loading ? (
            <Skeleton className="my-0.5 h-4.5 w-36" />
          ) : period === 'custom' && range ? (
            <Button
              variant="link"
              className="h-auto min-h-11 px-0 has-[>svg]:px-0 text-[15px] font-normal lg:-my-2.5"
              aria-label={t('insights.period.change', { range: dates })}
              onClick={() => onPickingChange(true)}
            >
              <CalendarDays aria-hidden="true" />
              {dates}
            </Button>
          ) : (
            <p className="text-[15px] text-muted-foreground">{dates}</p>
          )}
        </div>
        <PopoverAnchor asChild>
          <div className="lg:w-105">
            <Segmented<InsightsPeriod>
              label={t('insights.period.label')}
              value={picking ? 'custom' : period}
              onValueChange={(next) => {
                onPickingChange(next === 'custom')
                if (next !== 'custom') {
                  onSearchChange({ period: next })
                }
              }}
              options={INSIGHTS_PERIODS.map((value) => ({
                value,
                label: t(`insights.period.${value}`),
              }))}
            />
          </div>
        </PopoverAnchor>
      </header>
      {tooLong ? (
        <p role="alert" className="text-destructive">
          {t('insights.period.tooLong', { max: MAX_RANGE_DAYS })}
        </p>
      ) : null}
      <PopoverContent
        align="end"
        sideOffset={12}
        aria-label={t('insights.period.custom')}
        className="w-155 rounded-[24px] border-0 bg-card p-6"
      >
        {picker}
      </PopoverContent>
      {picking && !isDesktop ? (
        <section
          aria-label={t('insights.period.custom')}
          className="animate-in rounded-[24px] bg-card p-4.5 fade-in-0 slide-in-from-top-2"
        >
          {picker}
        </section>
      ) : null}
    </Popover>
  )
}
