import type { InsightsAreaDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { dayTitle } from '../lib/cards'
import { DetailRows } from './DetailRows'
import type { DetailRow } from './DetailRows'
import { Facts } from './Facts'

interface AreaDetailsProps {
  area: InsightsAreaDto
}

/** Where the area's time went: its tasks, or its longest days when the timer ran without any. */
export function AreaDetails({ area }: AreaDetailsProps) {
  const figure = (minutes: number) => (
    <b key="minutes" className="font-medium">
      {duration(minutes)}
    </b>
  )
  const title = (text: string) => (
    <span key="title" className="font-medium" title={text}>
      {text}
    </span>
  )
  const rest =
    area.minutes - area.tasks.reduce((sum, { minutes }) => sum + minutes, 0)
  const rows: DetailRow[] =
    area.tasks.length > 0
      ? [
          ...area.tasks.map((task): DetailRow => ({
            key: task.taskId,
            cells: [
              title(task.title),
              t(task.done ? 'insights.area.done' : 'insights.area.open'),
              figure(task.minutes),
            ],
          })),
          ...(rest > 0
            ? [
                {
                  key: 'rest',
                  cells: [
                    title(t('insights.area.rest')),
                    '',
                    figure(rest),
                  ] satisfies DetailRow['cells'],
                },
              ]
            : []),
        ]
      : area.days.map((day): DetailRow => ({
          key: day.date,
          cells: [
            title(dayTitle(day.date)),
            t(`insights.periods.${day.period}`),
            figure(day.minutes),
          ],
        }))
  return (
    <>
      <DetailRows layout="note" rows={rows} />
      <Facts
        facts={[
          {
            label: t('insights.area.planned'),
            value:
              area.plannedMinutes > 0 ? duration(area.plannedMinutes) : '—',
          },
          {
            label: t('insights.area.topPeriod'),
            value: area.topPeriod
              ? t(`insights.periods.${area.topPeriod}`)
              : '—',
          },
          {
            label: t('insights.topWeekday'),
            value:
              area.topWeekday === null
                ? '—'
                : t(`common.weekdays.${area.topWeekday}`),
          },
        ]}
      />
    </>
  )
}
