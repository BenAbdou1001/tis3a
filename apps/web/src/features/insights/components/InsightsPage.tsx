import type { InsightsHabitDto } from '@tis3a/contracts'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import { useInsights } from '../api/queries'
import type { InsightsRange, InsightsSearch } from '../types'
import { InsightsCards } from './InsightsCards'
import { InsightsHeader } from './InsightsHeader'
import { InsightsSkeleton } from './InsightsSkeleton'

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
  const loading = !data && !insights.error && !tooLong
  return (
    <div className="flex flex-col gap-4.5 lg:gap-7">
      <InsightsHeader
        search={search}
        onSearchChange={onSearchChange}
        range={range && data ? { from: data.recordFrom, to: range.to } : range}
        today={insights.today}
        weekStartDow={insights.weekStartDow}
        tooLong={tooLong}
        loading={loading}
        picking={picking}
        onPickingChange={setPicking}
      />
      {tooLong ? null : (
        // Phones choose the dates in place of the page; the cards come back with them.
        <div
          className={cn(
            'flex min-w-0 flex-col gap-8 lg:gap-14',
            picking
              ? 'max-lg:hidden'
              : 'max-lg:animate-in max-lg:fade-in-0 max-lg:slide-in-from-top-2',
          )}
        >
          <Body
            {...insights}
            period={search.period ?? 'month'}
            // A new period opens on its first card.
            key={range ? `${range.from}:${range.to}` : 'pending'}
          />
          {range ? (
            // Hidden, not gone, while another period loads: the open habit stays open.
            <div hidden={loading} className="min-w-0">
              {habits(range, data?.habits)}
            </div>
          ) : null}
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
  return <InsightsSkeleton />
}
