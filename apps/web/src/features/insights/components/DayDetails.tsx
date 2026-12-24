import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { dayTitle } from '../lib/cards'
import type { Insights } from '../types'
import { DetailRows } from './DetailRows'
import { TaskTicks } from './TaskTicks'

interface DayDetailsProps {
  insights: Insights
}

/** What the best day left behind (its note, finished tasks, habits), then the days closest to it. */
export function DayDetails({ insights }: DayDetailsProps) {
  const [best, ...others] = insights.days
  if (!best) {
    return null
  }
  return (
    <>
      <p className="mt-1.5 text-[19px] leading-[1.7] break-words lg:text-[22px]">
        {best.note || t('insights.day.noNote')}
      </p>
      <TaskTicks tasks={best.tasks} />
      {best.habits.length > 0 ? (
        <ul className="mt-4.5 flex list-none flex-wrap gap-x-5.5 gap-y-2 p-0">
          {best.habits.map((habit) => (
            <li key={habit.id} className="flex min-w-0 items-center gap-2">
              <Dot swatch={habit.swatch} />
              <span className="truncate">{habit.name}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {others.length > 0 ? (
        <>
          <h3 className="mt-7 text-lg font-medium">
            {t(
              insights.isFirstWeek
                ? 'insights.day.othersFirstWeek'
                : 'insights.day.others',
            )}
          </h3>
          <DetailRows
            layout="note"
            rows={others.map((day) => ({
              key: day.date,
              cells: [
                <b key="day" className="font-medium">
                  {dayTitle(day.date)}
                </b>,
                [...new Set(day.sessions.map(({ area }) => area.name))].join(
                  t('common.listSeparator'),
                ),
                <b key="minutes" className="font-medium">
                  {duration(day.minutes)}
                </b>,
              ],
            }))}
          />
        </>
      ) : null}
    </>
  )
}
