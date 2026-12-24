import type { InsightsAreaDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { duration, monthName } from '@/shared/lib/date'
import { strongestBar } from '../lib/cards'
import type { Insights } from '../types'
import { AreaName } from './AreaName'
import { DetailRows } from './DetailRows'
import { Facts } from './Facts'

interface TotalDetailsProps {
  insights: Insights
}

/** How an area moved against the period before; over a year, its strongest month. */
function change(area: InsightsAreaDto, unit: Insights['areaBarUnit']): string {
  if (unit === 'month') {
    return area.minutes > 0
      ? t('insights.total.areaBestMonth', {
          month: monthName(strongestBar([area])),
        })
      : ''
  }
  if (area.previousMinutes === null) {
    return ''
  }
  const delta = area.minutes - area.previousMinutes
  return delta === 0
    ? t('insights.total.unchanged')
    : t(delta > 0 ? 'insights.total.gained' : 'insights.total.lost', {
        minutes: duration(Math.abs(delta)),
      })
}

/** Every area against its plan and the period before. */
export function TotalDetails({ insights }: TotalDetailsProps) {
  const { areas, areaBarUnit, focus, dayCount } = insights
  const hasPlan = areas.some(({ plannedMinutes }) => plannedMinutes > 0)
  return (
    <>
      <DetailRows
        layout="figures"
        rows={areas.map((area) => ({
          key: area.areaId,
          cells: [
            <AreaName key="name" name={area.name} swatch={area.swatch} />,
            <b key="minutes" className="font-medium">
              {duration(area.minutes)}
            </b>,
            area.plannedMinutes > 0
              ? t('insights.total.planned', {
                  minutes: duration(area.plannedMinutes),
                })
              : hasPlan
                ? t('insights.total.notPlanned')
                : '',
            change(area, areaBarUnit),
          ],
        }))}
      />
      <Facts
        facts={[
          {
            label: t('insights.total.activeDays'),
            value: t('insights.total.activeOf', {
              active: focus.activeDays,
              count: dayCount,
            }),
          },
          {
            label: t('insights.total.perDay'),
            value: duration(focus.minutes / Math.max(focus.activeDays, 1)),
          },
          {
            label: t('insights.total.longest'),
            value: duration(focus.longestMinutes),
          },
        ]}
      />
    </>
  )
}
