import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { DetailsPanel } from '@/shared/components/common/DetailsPanel'
import { t } from '@/shared/i18n/t'
import { duration, hm, weekdayName } from '@/shared/lib/date'
import { SWATCH_FILL, SWATCH_LINE, SWATCH_RING } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { Cell, CellLine } from '../lib/calendar'
import type { WeekAreaName } from '../types'

interface CalendarCellProps {
  date: string
  cell: Cell
  /** Every active area, for names and colours. */
  areas: WeekAreaName[]
  /** The area in view: its cells stand out. */
  activeAreaId: string | null
  /** This week's blocks can still be planned. */
  canPlan: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  panel: () => ReactNode
}

/** One block of one day: work done filled, planned time outlined. It opens beside itself. */
export function CalendarCell({
  date,
  cell,
  areas,
  activeAreaId,
  canPlan,
  open,
  onOpenChange,
  panel,
}: CalendarCellProps) {
  if (cell.lines.length === 0) {
    return null
  }
  const areaOf = (line: CellLine) =>
    'areaId' in line ? areas.find(({ id }) => id === line.areaId) : undefined
  const nameOf = (line: CellLine) =>
    'areaId' in line
      ? (areaOf(line)?.name ??
        ('name' in line ? line.name : null) ??
        t('week.calendar.archived'))
      : t(line.kind === 'free' ? 'week.calendar.free' : 'week.calendar.rest')
  const single = cell.lines.length === 1
  const canOpen = cell.sessions.length > 0 || (canPlan && cell.ahead !== null)

  const lines = cell.lines.map((line) => {
    const area = areaOf(line)
    const name = nameOf(line)
    if (line.kind === 'rest') {
      return (
        <span
          key="rest"
          className="flex min-h-14 items-center justify-center rounded-[14px] px-3 text-sm text-muted-foreground group-hover:bg-background lg:min-h-20"
        >
          {name}
        </span>
      )
    }
    return (
      <span
        // One line per kind and area.
        key={`${line.kind}-${area?.id ?? name}`}
        className={cn(
          'flex rounded-[14px] px-3.5 text-sm group-hover:brightness-97 lg:px-2.5',
          single
            ? 'min-h-20 flex-col justify-between py-3'
            : // A column of the table is narrow: the length goes under the name.
              'min-h-11 justify-between gap-x-2 py-1.5 max-lg:items-center lg:flex-col',
          line.kind === 'done'
            ? area
              ? SWATCH_FILL[area.swatch]
              : 'bg-muted'
            : 'border-[1.5px] bg-card',
          line.kind === 'planned' && area && SWATCH_LINE[area.swatch],
          area &&
            area.id === activeAreaId && [
              'ring-2 ring-inset',
              SWATCH_RING[area.swatch],
            ],
        )}
      >
        <span
          className={cn(
            'flex min-w-0 items-center gap-1.5',
            line.kind === 'free' ? 'text-muted-foreground' : 'font-medium',
          )}
        >
          {line.kind === 'free' && canPlan ? (
            <Plus aria-hidden="true" className="size-4 shrink-0" />
          ) : null}
          <span className="min-w-0 truncate lg:line-clamp-2 lg:break-words lg:whitespace-normal">
            {name}
          </span>
        </span>
        <span className="flex shrink-0 items-center justify-between gap-2 text-[13px] whitespace-nowrap text-foreground/75">
          {duration(line.minutes)}
          {line.kind === 'done' && single ? (
            <span className="font-num text-xs lg:hidden">{hm(line.start)}</span>
          ) : null}
        </span>
      </span>
    )
  })
  // Where the guide's dot waits: planned time of the area in view.
  const isPlanned = cell.lines.some(
    (line) => line.kind === 'planned' && areaOf(line)?.id === activeAreaId,
  )
  const look = 'flex w-full flex-col gap-1.5 text-start'
  if (!canOpen) {
    return (
      <div data-planned={isPlanned || undefined} className={look}>
        {lines}
      </div>
    )
  }
  const label = t('week.calendar.cell', {
    day: weekdayName(date),
    block: t(`blocks.${cell.block}`),
    what: cell.lines
      .map((line) =>
        [
          nameOf(line),
          duration(line.minutes),
          ...(line.kind === 'done' ? [t('week.calendar.done')] : []),
          ...(line.kind === 'planned' ? [t('week.calendar.planned')] : []),
        ].join(' '),
      )
      .join(t('common.listSeparator')),
  })
  return (
    <DetailsPanel
      label={label}
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        <button
          type="button"
          data-planned={isPlanned || undefined}
          aria-label={label}
          className={cn(
            look,
            'group rounded-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=open]:outline-2 data-[state=open]:outline-offset-2 data-[state=open]:outline-foreground',
          )}
        >
          {lines}
        </button>
      }
    >
      {panel}
    </DetailsPanel>
  )
}
