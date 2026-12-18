import { BLOCKS } from '@tis3a/contracts'
import type { ScheduleMode } from '@tis3a/contracts'
import { Dot } from '@/shared/components/common/Dot'
import { t } from '@/shared/i18n/t'
import { weekdayName } from '@/shared/lib/date'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { allocateBlocks, plannedMinutes } from '../lib/allocation'
import type { PlanRow, PreviewDay } from '../types'

interface SchedulePreviewProps {
  mode: ScheduleMode
  rows: readonly PlanRow[]
  points: Readonly<Record<string, number>>
  total: number
  days: readonly PreviewDay[]
  weeklyTargetMinutes: number
}

/** Read-only: arrange shows the week's focus blocks coloured by area with a legend; own shows hours per area. */
export function SchedulePreview({
  mode,
  rows,
  points,
  total,
  days,
  weeklyTargetMinutes,
}: SchedulePreviewProps) {
  if (total === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('plans.schedule.empty')}
      </p>
    )
  }
  const withPoints = rows.filter((row) => (points[row.key] ?? 0) > 0)
  const nameOf = (row: PlanRow) => row.name.trim() || t('plans.points.newArea')

  if (mode === 'own') {
    return (
      <ul className="flex flex-col gap-2">
        {withPoints.map((row) => (
          <li key={row.key} className="flex items-center gap-2 text-sm">
            <Dot swatch={row.swatch} />
            {t('plans.schedule.ownItem', {
              area: nameOf(row),
              hours:
                plannedMinutes(points[row.key] ?? 0, weeklyTargetMinutes) / 60,
            })}
          </li>
        ))}
      </ul>
    )
  }

  // Columns: every block that is a focus block on some day of the week, in day order.
  const columns = BLOCKS.filter((block) =>
    days.some((day) => day.focusBlocks.some(({ name }) => name === block)),
  )
  if (columns.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('plans.schedule.noFocus')}
      </p>
    )
  }
  const order = rows.map((row) => ({
    key: row.key,
    points: points[row.key] ?? 0,
  }))

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-1 text-xs">
          <caption className="sr-only">{t('plans.schedule.caption')}</caption>
          <thead>
            <tr>
              <th scope="col" className="sr-only">
                {t('plans.schedule.day')}
              </th>
              {columns.map((block) => (
                <th
                  key={block}
                  scope="col"
                  className="px-1 text-center font-normal text-muted-foreground"
                >
                  {t(`blocks.${block}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => {
              const owners = allocateBlocks(day.focusBlocks, order)
              return (
                <tr key={day.date}>
                  <th
                    scope="row"
                    className="pe-2 text-start font-normal whitespace-nowrap text-muted-foreground"
                  >
                    {weekdayName(day.date)}
                  </th>
                  {columns.map((block) => {
                    const row = rows.find(
                      (entry) => entry.key === owners.get(block),
                    )
                    return (
                      <td key={block} className="p-0">
                        <span
                          className={cn(
                            'block h-6 min-w-8 rounded-sm',
                            row ? SWATCH_BG[row.swatch] : 'bg-muted',
                          )}
                        >
                          <span className="sr-only">
                            {row ? nameOf(row) : t('plans.schedule.free')}
                          </span>
                        </span>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <ul
        aria-label={t('plans.schedule.legend')}
        className="flex flex-wrap gap-x-4 gap-y-2 text-sm"
      >
        {withPoints.map((row) => (
          <li key={row.key} className="flex items-center gap-2">
            <Dot swatch={row.swatch} />
            {nameOf(row)}
          </li>
        ))}
      </ul>
    </div>
  )
}
