import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { bestPeriod } from '../lib/cards'
import type { Insights } from '../types'
import { DetailRows } from './DetailRows'
import { Facts } from './Facts'

interface TimeDetailsProps {
  insights: Insights
}

/** The time after each prayer with the area that took most of it. */
export function TimeDetails({ insights }: TimeDetailsProps) {
  const best = bestPeriod(insights)
  return (
    <>
      <DetailRows
        layout="note"
        rows={insights.periods
          .filter(
            ({ period, minutes }) => period !== 'beforeFajr' || minutes > 0,
          )
          .map(({ period, minutes, topAreaId }) => {
            const area = insights.areas.find(
              ({ areaId }) => areaId === topAreaId,
            )
            return {
              key: period,
              cells: [
                <b key="period" className="font-medium">
                  {t(`insights.periods.${period}`)}
                </b>,
                area ? (
                  <span key="area" className="flex items-center gap-2">
                    <Dot swatch={area.swatch} />
                    <span className="truncate">
                      {t('insights.time.mostly', { area: area.name })}
                    </span>
                  </span>
                ) : (
                  t('insights.time.none')
                ),
                minutes > 0 ? (
                  <b key="minutes" className="font-medium">
                    {duration(minutes)}
                  </b>
                ) : (
                  ''
                ),
              ],
            }
          })}
      />
      {best ? (
        <Facts
          facts={[
            {
              label: t('insights.time.sessions', {
                period: t(`insights.periods.${best.period}`),
              }),
              value: String(best.sessions),
            },
            {
              label: t('insights.time.average'),
              value: duration(best.averageMinutes),
            },
            {
              label: t('insights.time.topWeekday'),
              value:
                best.topWeekday === null
                  ? '—'
                  : t(`common.weekdays.${best.topWeekday}`),
            },
          ]}
        />
      ) : null}
    </>
  )
}
