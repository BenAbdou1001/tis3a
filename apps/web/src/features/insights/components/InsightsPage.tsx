import type { InsightsHabitDto } from '@tis3a/contracts'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import { useInsights } from '../api/queries'
import type { InsightsRange, InsightsSearch } from '../types'
import { InsightsCards } from './InsightsCards'
import { InsightsHeader } from './InsightsHeader'

interface InsightsPageProps {
  search: InsightsSearch
  onSearchChange: (search: InsightsSearch) => void
  /** The habits over the same days (habits feature). `records` come with the figures. */
  habits: (
    range: InsightsRange,
    records: InsightsHabitDto[] | undefined,
  ) => ReactNode
}

/** Insights: one period for the whole page, its cards with the story behind the open one, then the habits. */
export function InsightsPage({
  search,
  onSearchChange,
  habits,
}: InsightsPageProps) {
  const insights = useInsights(search)
  const { data, range, tooLong } = insights
  const [picking, setPicking] = useState(false)
  return (
    <div className="flex flex-col gap-4.5 lg:gap-7">
      <InsightsHeader
        search={search}
        onSearchChange={onSearchChange}
        range={range && data ? { from: data.recordFrom, to: range.to } : range}
        today={insights.today}
        weekStartDow={insights.weekStartDow}
        tooLong={tooLong}
        picking={picking}
        onPickingChange={setPicking}
      />
      {tooLong ? null : (
        // Phones choose the dates in place of the page; the cards come back with them.
        <div
          className={cn(
            'flex min-w-0 flex-col gap-8 lg:gap-14',
            picking && 'max-lg:hidden',
          )}
        >
          <Body
            {...insights}
            period={search.period ?? 'month'}
            // A new period opens on its first card.
            key={range ? `${range.from}:${range.to}` : 'pending'}
          />
          {range ? habits(range, data?.habits) : null}
        </div>
      )}
    </div>
  )
}

function Body({
  data,
  error,
  retry,
  period,
}: Pick<ReturnType<typeof useInsights>, 'data' | 'error' | 'retry'> & {
  period: NonNullable<InsightsSearch['period']>
}) {
  if (data) {
    return data.focus.sessions === 0 ? (
      <EmptyState
        title={t('insights.empty.title')}
        description={t('insights.empty.description')}
      />
    ) : (
      <InsightsCards insights={data} period={period} />
    )
  }
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-[24px] bg-card p-5 lg:p-7"
      >
        <p>{errorMessage(error)}</p>
        <Button variant="outline" className="min-h-11" onClick={retry}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  return (
    <output
      aria-busy="true"
      aria-label={t('common.pending')}
      className="flex flex-col gap-5"
    >
      <Skeleton className="h-11 rounded-full lg:h-23 lg:rounded-[22px]" />
      <span className="grid gap-3 lg:grid-cols-[392px_minmax(0,1fr)] lg:gap-5">
        <Skeleton className="h-109 rounded-[28px] lg:h-138 lg:rounded-[32px]" />
        <Skeleton className="h-109 rounded-[24px] lg:h-138" />
      </span>
    </output>
  )
}
