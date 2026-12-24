import type { ReactNode } from 'react'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { useInsights } from '../api/queries'
import type { Insights, InsightsSearch } from '../types'
import { InsightsHeader, Overview } from './InsightsHeader'
import { PlannedVsActual, Progress, WhenYouFocus } from './MainCards'
import { Distribution, Habits, Method, Observations } from './SideCards'

interface InsightsPageProps {
  search: InsightsSearch
  onSearchChange: (search: InsightsSearch) => void
  /** Every habit's streak and year (habits feature); not tied to the chosen period. */
  habitStreaks: ReactNode
}

/** A period with no session and no habit check-off has nothing to explain. */
const isEmpty = (insights: Insights) =>
  insights.focus.sessions === 0 &&
  insights.habits.every((habit) => habit.done === 0)

/** Insights of one period: header and stats, the main and side columns of cards, then how it is calculated. */
export function InsightsPage({
  search,
  onSearchChange,
  habitStreaks,
}: InsightsPageProps) {
  const insights = useInsights(search)
  return (
    <div className="flex flex-col gap-6">
      <InsightsHeader
        search={search}
        onSearchChange={onSearchChange}
        range={insights.range}
        today={insights.today}
      />
      <Body {...insights} />
      {habitStreaks}
      {insights.data && !isEmpty(insights.data) ? <Method /> : null}
    </div>
  )
}

function Body({
  data,
  error,
  retry,
  tooLong,
}: Pick<
  ReturnType<typeof useInsights>,
  'data' | 'error' | 'retry' | 'tooLong'
>) {
  if (tooLong) {
    return null
  }
  if (data) {
    return isEmpty(data) ? (
      <EmptyState
        title={t('insights.empty.title')}
        description={t('insights.empty.description')}
      />
    ) : (
      <>
        <Overview focus={data.focus} previous={data.previous} />
        {/* Two stacked columns: no card waits on a taller neighbour, and each column's last card stretches. */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-6">
            <PlannedVsActual insights={data} />
            <WhenYouFocus insights={data} />
            <Progress insights={data} />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
            <Observations insights={data} />
            <Distribution insights={data} />
            <Habits insights={data} />
          </div>
        </div>
      </>
    )
  }
  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5 sm:p-6"
      >
        <p className="text-sm">{errorMessage(error)}</p>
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
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]"
    >
      <Skeleton className="h-96 rounded-2xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </output>
  )
}
