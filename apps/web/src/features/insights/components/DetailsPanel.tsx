import type { InsightsAreaDto } from '@tis3a/contracts'
import type { RefObject } from 'react'
import { t } from '@/shared/i18n/t'
import type { Insights, InsightsCard } from '../types'
import { AreaChips } from './AreaChips'
import { AreaDetails } from './AreaDetails'
import { DayDetails } from './DayDetails'
import { GoalDetails } from './GoalDetails'
import { ShareCardButton } from './ShareCardButton'
import { TimeDetails } from './TimeDetails'
import { TotalDetails } from './TotalDetails'

interface DetailsPanelProps {
  card: InsightsCard
  openCard: RefObject<HTMLElement | null>
  insights: Insights
  area: InsightsAreaDto | undefined
  onAreaChange: (areaId: string) => void
}

/** What stands behind the open card, never what the card already says. */
export function DetailsPanel({
  card,
  openCard,
  insights,
  area,
  onAreaChange,
}: DetailsPanelProps) {
  const title = (
    <h2 className="text-lg font-medium">{t(`insights.${card.id}.details`)}</h2>
  )
  return (
    <section className="flex min-w-0 flex-col rounded-[24px] bg-card px-5 pt-5.5 pb-5 lg:rounded-[32px] lg:px-10 lg:pt-7 lg:pb-8">
      <div className="mb-1 flex items-start justify-between gap-4 lg:mb-2.5">
        {card.id === 'area' ? (
          <AreaChips
            areas={insights.areas}
            active={area?.areaId}
            onChange={onAreaChange}
          />
        ) : (
          <div className="flex items-center lg:min-h-11">{title}</div>
        )}
        <ShareCardButton
          card={card}
          openCard={openCard}
          className="max-lg:hidden"
        />
      </div>
      {card.id === 'area' ? title : null}
      <Details card={card} insights={insights} area={area} />
      <ShareCardButton
        card={card}
        openCard={openCard}
        className="mt-6 w-full lg:hidden"
      />
    </section>
  )
}

function Details({
  card,
  insights,
  area,
}: Pick<DetailsPanelProps, 'card' | 'insights' | 'area'>) {
  switch (card.id) {
    case 'total':
      return <TotalDetails insights={insights} />
    case 'area':
      return area ? <AreaDetails area={area} /> : null
    case 'time':
      return <TimeDetails insights={insights} />
    case 'day':
      return <DayDetails insights={insights} />
    case 'goal':
      return <GoalDetails goals={insights.goals} />
  }
}
