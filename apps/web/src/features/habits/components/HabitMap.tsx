import type { Swatch } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import {
  dayNumber,
  fullDate,
  monthName,
  weekdayLetter,
  weekdayName,
} from '@/shared/lib/date'
import {
  SWATCH_BG,
  SWATCH_MID_TEXT,
  SWATCH_RING,
  SWATCH_TEXT,
} from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { addDays } from '@/shared/lib/week'
import { heatCells, heatSummary, monthStarts } from '../lib/heatmap'
import type { HeatCell, HeatLevel } from '../lib/heatmap'
import type { HabitHistoryDay } from '../types'

interface HabitMapProps {
  /** Consecutive, oldest first. */
  days: HabitHistoryDay[]
  /** The first day of this week, from the habit's week. */
  weekStart: string
  swatch: Swatch
}

/** Up to here a day has room for its number; up to `SOME` weeks for the names of the weekdays. */
const FEW = 6
const SOME = 26
const WEEK = [0, 1, 2, 3, 4, 5, 6]

const LEVEL_OPACITY: Record<Exclude<HeatLevel, 0>, string> = {
  1: 'opacity-35',
  2: 'opacity-55',
  3: 'opacity-80',
  4: 'opacity-100',
}

function cellState(cell: HeatCell): string {
  return t(
    `week.habits.states.${
      cell.forgiven
        ? 'rest'
        : cell.level === 0
          ? 'missed'
          : cell.late
            ? 'late'
            : 'done'
    }`,
  )
}

/**
 * The days of the period by weeks, one column a week, sized to fit without scrolling. A done day is shaded by its streak
 * at that date, a miss stays empty, a forgiven rest day is outlined. Screen readers get the summary instead.
 */
export function HabitMap({ days, weekStart, swatch }: HabitMapProps) {
  const cells = heatCells(days, weekStart)
  const columns = (cells.at(-1)?.column ?? 0) + 1
  const size = columns <= FEW ? 'few' : columns <= SOME ? 'some' : 'many'
  // A name needs room before the next one.
  const room = size === 'some' ? 3 : 4
  const months =
    size === 'few'
      ? []
      : monthStarts(cells).filter(
          (month, index, all) =>
            (all[index + 1]?.column ?? columns) - month.column >= room,
        )
  return (
    <div className="min-w-0">
      <p className="sr-only">
        {t('habits.streaks.summary', heatSummary(days))}
      </p>
      <div
        aria-hidden="true"
        className={cn(
          'grid',
          size === 'many' ? 'gap-[1.5px] lg:gap-1' : 'gap-1.25 lg:gap-1.5',
        )}
        style={{
          gridTemplateColumns: `${size === 'many' ? '' : 'auto '}repeat(${columns}, minmax(0, 1fr))`,
        }}
      >
        {months.map((month, index) => (
          <span
            key={month.date}
            className={cn(
              'h-6 w-0 text-sm leading-none whitespace-nowrap text-muted-foreground',
              // A phone has room for every third name of a year.
              size === 'many' && index % 3 !== 0 && 'max-lg:invisible',
            )}
            style={{
              gridColumn: month.column + (size === 'many' ? 1 : 2),
              gridRow: 1,
            }}
          >
            {monthName(month.date)}
          </span>
        ))}
        {size === 'many'
          ? null
          : WEEK.map((row) => {
              const day = addDays(weekStart, row)
              return (
                <span
                  key={day}
                  style={{ gridColumn: 1, gridRow: row + 2 }}
                  className="flex items-center pe-2 text-sm text-muted-foreground lg:pe-4"
                >
                  <span className="lg:hidden">{weekdayLetter(day)}</span>
                  <span className="max-lg:hidden">{weekdayName(day)}</span>
                </span>
              )
            })}
        {cells.map((cell) => (
          <span
            key={cell.date}
            data-level={cell.level}
            data-forgiven={cell.forgiven || undefined}
            title={t('habits.streaks.cell', {
              date: fullDate(cell.date),
              state: cellState(cell),
            })}
            style={{
              gridColumn: cell.column + (size === 'many' ? 1 : 2),
              gridRow: cell.row + 2,
            }}
            className={cn(
              'relative grid place-items-center overflow-hidden text-sm',
              size === 'few' && 'h-8 rounded-[9px] lg:h-8.5',
              size === 'some' &&
                'aspect-square rounded-[5px] lg:aspect-auto lg:h-8.5 lg:rounded-[9px]',
              size === 'many' && 'aspect-square rounded-[2px] lg:rounded-[4px]',
              cell.level === 0 && 'bg-card',
              cell.level === 3 && SWATCH_MID_TEXT,
              cell.level === 4 && SWATCH_TEXT[swatch],
              cell.forgiven && [
                'ring-inset',
                size === 'many' ? 'ring-1 lg:ring-2' : 'ring-2',
                SWATCH_RING[swatch],
              ],
            )}
          >
            {cell.level === 0 ? null : (
              <span
                className={cn(
                  'absolute inset-0',
                  SWATCH_BG[swatch],
                  LEVEL_OPACITY[cell.level],
                )}
              />
            )}
            {size === 'few' ? (
              <span className="relative">{dayNumber(cell.date)}</span>
            ) : null}
          </span>
        ))}
      </div>
    </div>
  )
}
