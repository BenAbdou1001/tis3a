import type { InsightsAreaDto, InsightsDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { dayMonth, duration, monthName } from '@/shared/lib/date'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { barLabels } from '../lib/bars'

interface AreaBarsProps {
  area: InsightsAreaDto
  unit: InsightsDto['areaBarUnit']
}

/** From here bars and their labels are too close for the wide gap. */
const MANY = 8

/** The area's days, weeks or months; the strongest is solid and carries its hours. */
export function AreaBars({ area, unit }: AreaBarsProps) {
  const labels = barLabels(
    area.bars.map(({ start }) => start),
    unit,
  )
  const most = Math.max(...area.bars.map(({ minutes }) => minutes), 1)
  const best = area.bars.findIndex(({ minutes }) => minutes === most)
  const name = unit === 'month' ? monthName : dayMonth
  return (
    <>
      <p className="sr-only">
        {area.bars
          .map(({ start, minutes }) => `${name(start)} ${duration(minutes)}`)
          .join(t('common.listSeparator'))}
      </p>
      <div
        aria-hidden="true"
        className={cn('flex', area.bars.length > MANY ? 'gap-1.5' : 'gap-3')}
      >
        {area.bars.map(({ start, minutes }, index) => (
          <div key={start} className="flex min-w-0 flex-1 flex-col">
            {/* A label may be wider than its bar: it has no width of its own. */}
            <div className="flex h-50 flex-col items-center justify-end">
              {index === best ? (
                <span className="flex h-7 w-0 justify-center text-[15px] font-medium whitespace-nowrap">
                  {duration(minutes)}
                </span>
              ) : null}
              <span
                style={{ height: `${(minutes / most) * 85}%` }}
                className={cn(
                  'block w-full rounded-[10px]',
                  SWATCH_BG[area.swatch],
                  minutes === 0
                    ? 'min-h-1.25 opacity-25'
                    : ['min-h-2', index !== best && 'opacity-55'],
                )}
              />
            </div>
            <span
              className={cn(
                'mt-2 flex h-6 w-0 text-sm whitespace-nowrap',
                area.bars.length > MANY
                  ? 'justify-start'
                  : 'mx-auto justify-center',
              )}
            >
              {labels[index]}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}
