import type { Swatch } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { fullDate, monthName } from '@/shared/lib/date'
import { SWATCH_BG, SWATCH_RING } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import {
  HEAT_COLUMNS,
  heatCells,
  heatSummary,
  monthStarts,
} from '../lib/heatmap'
import type { HeatCell, HeatLevel } from '../lib/heatmap'
import type { HabitHistoryDay } from '../types'

interface YearHeatmapProps {
  history: HabitHistoryDay[]
  /** The first day of this week, from the habit's week. */
  weekStart: string
  swatch: Swatch
  best: number
}

// The swatch at four strengths; level 0 (not done) is the muted track.
const LEVEL_OPACITY: Record<Exclude<HeatLevel, 0>, string> = {
  1: 'opacity-30',
  2: 'opacity-55',
  3: 'opacity-80',
  4: 'opacity-100',
}

const CELL = 'size-3 rounded-[3px]'
// In the grid a cell takes 1/53 of the width, so the whole year fits without scrolling.
const GRID_CELL = 'aspect-square w-full rounded-[2px]'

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

function Swatched({
  level,
  swatch,
  size = CELL,
  className,
}: {
  level: HeatLevel
  swatch: Swatch
  size?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        size,
        'block',
        level === 0 ? 'bg-muted' : [SWATCH_BG[swatch], LEVEL_OPACITY[level]],
        className,
      )}
    />
  )
}

/**
 * The last 365 days, one column per week (this week last), right to left with the reading order. A done day is shaded
 * by its streak at that date; a miss stays empty; a forgiven rest day is outlined. The grid is decoration for screen
 * readers, which read the summary instead.
 */
export function YearHeatmap({
  history,
  weekStart,
  swatch,
  best,
}: YearHeatmapProps) {
  const cells = heatCells(history, weekStart)
  // A month with under 4 columns at either edge has no room for its name.
  const months = monthStarts(cells).filter(
    (month, index, all) =>
      (all[index + 1]?.column ?? HEAT_COLUMNS) - month.column >= 4,
  )
  const summary = heatSummary(history)
  return (
    <div className="flex flex-col gap-2">
      <p className="sr-only">
        {t('habits.streaks.summary', {
          ...summary,
          best: t('habits.streaks.days', { count: best }),
        })}
      </p>
      <div aria-hidden="true" className="overflow-hidden">
        <div
          className="grid w-full gap-px sm:gap-[3px]"
          style={{
            gridTemplateColumns: `repeat(${HEAT_COLUMNS}, minmax(0, 1fr))`,
          }}
        >
          {months.map((month, index) => (
            <span
              key={month.date}
              // A phone has room for every other month name.
              className={cn(
                'mb-1 whitespace-nowrap text-xs leading-none text-muted-foreground',
                index % 2 === 1 && 'max-sm:invisible',
              )}
              style={{ gridColumn: month.column + 1, gridRow: 1 }}
            >
              {monthName(month.date)}
            </span>
          ))}
          {cells.map((cell) => (
            <span
              key={cell.date}
              data-level={cell.level}
              data-forgiven={cell.forgiven || undefined}
              title={t('habits.streaks.cell', {
                date: fullDate(cell.date),
                state: cellState(cell),
              })}
              style={{ gridColumn: cell.column + 1, gridRow: cell.row + 2 }}
              className="block"
            >
              {cell.forgiven ? (
                <span
                  className={cn(
                    GRID_CELL,
                    'block bg-muted ring-1 ring-inset sm:ring-2',
                    SWATCH_RING[swatch],
                  )}
                />
              ) : (
                <Swatched level={cell.level} swatch={swatch} size={GRID_CELL} />
              )}
            </span>
          ))}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground"
      >
        <span>{t('habits.streaks.less')}</span>
        {([0, 1, 2, 3, 4] as const).map((level) => (
          <Swatched key={level} level={level} swatch={swatch} />
        ))}
        <span>{t('habits.streaks.more')}</span>
        <span
          className={cn(
            CELL,
            'ms-3 block bg-muted ring-2 ring-inset',
            SWATCH_RING[swatch],
          )}
        />
        <span>{t('habits.streaks.rest')}</span>
      </div>
    </div>
  )
}
