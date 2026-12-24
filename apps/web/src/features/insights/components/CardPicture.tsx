import type { InsightsAreaDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { bestPeriod } from '../lib/cards'
import type { Insights, InsightsCardId } from '../types'
import { AreaBars } from './AreaBars'
import { Bands } from './Bands'
import { PrayerArches } from './PrayerArches'

interface CardPictureProps {
  id: Exclude<InsightsCardId, 'goal'>
  insights: Insights
  area: InsightsAreaDto | undefined
}

/** What each card draws: areas stacked by their hours, an area's weeks, an arch per prayer, or the best day's work. */
export function CardPicture({ id, insights, area }: CardPictureProps) {
  switch (id) {
    case 'total':
      return (
        <Bands
          bands={insights.areas.map((row) => ({
            key: row.areaId,
            name: row.name,
            swatch: row.swatch,
            minutes: row.minutes,
          }))}
        />
      )
    case 'area':
      return area ? <AreaBars area={area} unit={insights.areaBarUnit} /> : null
    case 'time':
      return (
        <PrayerArches
          periods={insights.periods}
          best={bestPeriod(insights)?.period}
        />
      )
    case 'day':
      return (
        <Bands
          isSoft
          bands={(insights.days[0]?.sessions ?? []).map((session) => ({
            key: `${session.area.id}:${session.period}`,
            name: session.area.name,
            note: t(`insights.periods.${session.period}`),
            figure: duration(session.minutes),
            swatch: session.area.swatch,
            minutes: session.minutes,
          }))}
        />
      )
  }
}
