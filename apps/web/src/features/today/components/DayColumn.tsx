import type { Block } from '@tis3a/contracts'
import { Link } from '@tanstack/react-router'
import { Moon, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/shared/components/ui/popover'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/shared/components/ui/sheet'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { t } from '@/shared/i18n/t'
import { dayMonth, duration, hm, weekdayName } from '@/shared/lib/date'
import { DIRECTION, getLocale } from '@/shared/lib/locale'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { toDay } from '../lib/day'
import type { DayLine, DayRow } from '../lib/day'
import type { TodayArea, TodayBlock, TodayView } from '../types'

interface DayColumnProps {
  view: TodayView
  minute: number
  areas: TodayArea[]
  /** The block whose panel is open. */
  opened: Block | null
  onOpen: (block: Block | null) => void
  panel: (block: TodayBlock) => ReactNode
  onLogEarlier: () => void
}

/** "يومك": the prayers, and between them the areas worked on, running or suggested. Free time reads as free, not as missing. */
export function DayColumn({
  view,
  minute,
  areas,
  opened,
  onOpen,
  panel,
  onLogEarlier,
}: DayColumnProps) {
  const rows = toDay(view, minute)
  const minutes = view.sessions.reduce((sum, s) => sum + s.minutes, 0)
  return (
    <section className="flex min-w-0 flex-col gap-2 rounded-2xl border bg-card p-3">
      <div className="flex flex-col ps-3">
        <div className="flex min-h-11 items-center justify-between gap-2">
          <h2 className="text-base font-medium">{t('today.day.title')}</h2>
          <Button variant="ghost" className="min-h-11" onClick={onLogEarlier}>
            <Plus aria-hidden="true" />
            {t('today.day.logEarlier')}
          </Button>
        </div>
        <p className="flex flex-wrap justify-between gap-x-3 pe-3 text-sm text-muted-foreground">
          <span>
            {weekdayName(view.date)}
            {t('common.listSeparator')}
            {dayMonth(view.date)}
          </span>
          <span>
            {minutes > 0
              ? t('today.day.focused', { length: duration(minutes) })
              : t('today.day.nothing')}
          </span>
        </p>
      </div>
      {/* Beside taller cards the rows spread out, so the column never ends in a gap. */}
      <ol className="m-0 flex flex-1 list-none flex-col justify-between gap-1 p-0">
        {rows.map((row) =>
          row.kind === 'prayer' ? (
            <PrayerRow key={row.prayer.name} row={row} />
          ) : (
            <BlockItem
              key={row.block.name}
              row={row}
              areas={areas}
              open={opened === row.block.name}
              onOpenChange={(open) => onOpen(open ? row.block.name : null)}
              panel={() => panel(row.block)}
            />
          ),
        )}
      </ol>
      {view.blocks.length === 0 ? (
        <p className="px-3 text-sm text-muted-foreground">
          {t('today.day.noBlocks')}
        </p>
      ) : null}
      {view.hasPlan ? null : (
        <Button
          asChild
          variant="ghost"
          className="min-h-11 self-start text-primary"
        >
          <Link to="/plan">{t('today.day.plan')}</Link>
        </Button>
      )}
    </section>
  )
}

function PrayerRow({ row }: { row: Extract<DayRow, { kind: 'prayer' }> }) {
  return (
    <li className="flex min-h-7 items-center gap-2.5 px-3 text-sm">
      <span
        aria-hidden="true"
        className={cn(
          'size-2 shrink-0 rounded-full',
          row.isNow ? 'bg-primary' : 'bg-foreground',
        )}
      />
      <span className="font-medium">{t(`prayers.${row.prayer.name}`)}</span>
      {row.isNow ? (
        <span className="font-medium text-primary">{t('today.day.now')}</span>
      ) : row.left !== null ? (
        <span className="text-xs text-muted-foreground">
          {t('today.inTime', { time: duration(row.left) })}
        </span>
      ) : null}
      <span className="ms-auto font-num text-xs text-muted-foreground">
        {hm(row.prayer.minute)}
      </span>
    </li>
  )
}

type BlockRow = Extract<DayRow, { kind: 'block' }>

/** A block, one line per thing it holds; choosing it opens its panel beside it (a sheet on phones). */
function BlockItem({
  row,
  areas,
  open,
  onOpenChange,
  panel,
}: {
  row: BlockRow
  areas: TodayArea[]
  open: boolean
  onOpenChange: (open: boolean) => void
  panel: () => ReactNode
}) {
  const isDesktop = useIsDesktop()
  const name = t(`blocks.${row.block.name}`)
  const lines = row.lines.map((line, index) => ({
    ...toText(line, areas),
    kind: line.kind,
    // Lines have no id and never change places: the position names them.
    key: index,
  }))
  const single = lines.length === 1
  const button = (
    <button
      type="button"
      data-current={row.isNow || undefined}
      // The eye reads the block from the prayers around it; a screen reader is told.
      aria-label={[
        name,
        ...lines.map(({ what, note }) => `${what} ${note}`),
      ].join(t('common.listSeparator'))}
      className={cn(
        'flex w-full flex-col gap-0.5 overflow-hidden rounded-xl text-start text-sm hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=open]:ring-2 data-[state=open]:ring-foreground',
        row.isNow && 'ring-2 ring-primary',
      )}
    >
      {lines.map(({ key, kind, what, note, area }) => (
        <span
          key={key}
          className={cn(
            'flex w-full flex-1 items-center gap-2.5 px-3',
            single ? 'min-h-11' : 'min-h-7',
            kind === 'area'
              ? 'font-medium'
              : !row.isNow && 'text-muted-foreground',
            area
              ? SWATCH_SOFT[area.swatch]
              : kind !== 'open' && 'bg-background',
          )}
        >
          {area ? (
            <Dot swatch={area.swatch} className="size-3" />
          ) : kind === 'rest' ? (
            <Moon aria-hidden="true" className="-mx-0.5 size-4 shrink-0" />
          ) : null}
          <span className="min-w-0 flex-1 truncate">{what}</span>
          <span className="shrink-0 text-xs font-normal">{note}</span>
        </span>
      ))}
    </button>
  )
  return (
    // Blocks share the height left beside the other cards, up to a comfortable size.
    <li
      className={cn('flex', single ? 'max-h-24 flex-1' : 'max-h-44 flex-auto')}
    >
      {isDesktop ? (
        <Popover open={open} onOpenChange={onOpenChange}>
          <PopoverTrigger asChild>{button}</PopoverTrigger>
          <PopoverContent
            aria-label={name}
            side={DIRECTION[getLocale()] === 'rtl' ? 'left' : 'right'}
            align="start"
            sideOffset={12}
            collisionPadding={16}
            className="max-h-(--radix-popover-content-available-height) w-96 overflow-y-auto rounded-2xl bg-card p-2"
          >
            {panel()}
          </PopoverContent>
        </Popover>
      ) : (
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetTrigger asChild>{button}</SheetTrigger>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            aria-describedby={undefined}
            className="max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-card p-3"
          >
            <SheetTitle className="sr-only">{name}</SheetTitle>
            {panel()}
            <SheetClose asChild>
              <Button variant="outline" className="min-h-11 shrink-0">
                {t('common.close')}
              </Button>
            </SheetClose>
          </SheetContent>
        </Sheet>
      )}
    </li>
  )
}

/** A line in words, with its area; an area archived since keeps the name its session has. */
function toText(line: DayLine, areas: TodayArea[]) {
  if (line.kind !== 'area') {
    return {
      what: t(line.kind === 'rest' ? 'today.day.rest' : 'today.day.free'),
      note: duration(line.minutes),
    }
  }
  const area = areas.find((a) => a.id === line.areaId)
  const length = duration(line.minutes)
  const note = {
    running: () => t('today.day.now'),
    logged: () => duration(line.worked),
    suggested: () => t('today.day.suggested', { length }),
    planned: () =>
      line.worked > 0
        ? t('today.day.workedOf', { worked: duration(line.worked), length })
        : length,
  }[line.state]()
  return {
    what: area?.name ?? line.name ?? t('today.timer.archivedArea'),
    note,
    area,
  }
}
