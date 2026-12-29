import { useState } from 'react'
import type { ReactNode } from 'react'
import { Coffee, Target } from 'lucide-react'
import type { Block, BlockSettingDto, ScheduleMode } from '@tis3a/contracts'
import { BlockHead } from '@/shared/components/common/BlockHead'
import { DayPicker } from '@/shared/components/common/DayPicker'
import { PrayerLine } from '@/shared/components/common/PrayerLine'
import { Segmented } from '@/shared/components/common/Segmented'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { t } from '@/shared/i18n/t'
import { prayerBefore } from '@/shared/lib/blocks'
import { dayMonth, duration, weekdayName } from '@/shared/lib/date'
import { SWATCH_FILL } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useSaveBlocks } from '../api/mutations'
import { plannedMinutes } from '../lib/allocation'
import type { PlanSlot } from '../lib/allocation'
import { planDays } from '../lib/calendar'
import type { PlanCell, PlanDay } from '../lib/calendar'
import type { PlanNow, PlanRow, PreviewDay } from '../types'
import { PlanSection } from './PlanSection'

interface PlanCalendarProps {
  mode: ScheduleMode
  onModeChange: (mode: ScheduleMode) => void
  rows: readonly PlanRow[]
  points: Readonly<Record<string, number>>
  weeklyTargetMinutes: number
  days: readonly PreviewDay[]
  blocks: readonly BlockSettingDto[]
  now: PlanNow
  /** In the guide: the day the week starts on, in the place of who arranges it; the week then fills cell by cell. */
  weekStart?: ReactNode
}

/** The week as the points leave it, by days and blocks. The head of a block switches it between focus and rest, every day. */
export function PlanCalendar({
  mode,
  onModeChange,
  rows,
  points,
  weeklyTargetMinutes,
  days,
  blocks,
  now,
  weekStart,
}: PlanCalendarProps) {
  const isDesktop = useIsDesktop()
  const save = useSaveBlocks()
  const hours =
    mode === 'arrange'
      ? rows.map(({ key }) => ({
          key,
          minutes: plannedMinutes(points[key] ?? 0, weeklyTargetMinutes),
        }))
      : []
  const ahead = planDays(days, blocks, hours, now)
  const placed = ahead.flatMap(({ cells }) => cells.map(({ slot }) => slot))
  const sum = (slots: readonly (PlanSlot | null)[]) =>
    slots.reduce((total, slot) => total + (slot?.minutes ?? 0), 0)
  const unplaced = sum(hours) - sum(placed)
  const times = days.find(({ date }) => date === ahead[0]?.date)?.prayers ?? []
  const timeOf = (block: Block) =>
    times.find(({ name }) => name === prayerBefore(block))?.time ?? ''
  const toggle = (block: Block) => {
    const focus = blocks.some((b) => b.block === block && b.type === 'focus')
    const Icon = focus ? Target : Coffee
    return (
      <button
        type="button"
        data-guide={block === ahead[0]?.cells[1]?.block ? 'rest' : undefined}
        onClick={() =>
          save.mutate(
            blocks.map((b) =>
              b.block === block ? { ...b, type: focus ? 'rest' : 'focus' } : b,
            ),
          )
        }
        className="flex min-h-14 w-full flex-col items-start justify-center rounded-[14px] bg-background px-3 py-1.5 text-start transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="text-[15px] leading-tight font-medium">
          {t(`blocks.${block}`)}
        </span>{' '}
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Icon aria-hidden="true" className="icon-swap size-3.5 shrink-0" />
          {t(focus ? 'settings.day.focus' : 'settings.day.rest')}
        </span>
      </button>
    )
  }
  return (
    <PlanSection
      title={t('plans.calendar.title')}
      hint={weekStart ? undefined : t('plans.calendar.hint')}
      action={
        weekStart ?? (
          <Segmented<ScheduleMode>
            label={t('plans.calendar.mode')}
            value={mode}
            onValueChange={onModeChange}
            className="sm:w-80"
            options={[
              { value: 'arrange', label: t('plans.schedule.arrange') },
              { value: 'own', label: t('plans.schedule.own') },
            ]}
          />
        )
      }
    >
      {isDesktop ? (
        <Table
          days={ahead}
          rows={rows}
          toggle={toggle}
          timeOf={timeOf}
          inWaves={Boolean(weekStart)}
        />
      ) : (
        <DayByDay
          days={ahead}
          rows={rows}
          toggle={toggle}
          timeOf={timeOf}
          today={now.date}
          inWaves={Boolean(weekStart)}
        />
      )}
      {unplaced > 0 ? (
        <output className="block text-warning">
          {t('plans.calendar.unplaced', { length: duration(unplaced) })}
        </output>
      ) : null}
    </PlanSection>
  )
}

interface CalendarViewProps {
  days: readonly PlanDay[]
  rows: readonly PlanRow[]
  toggle: (block: Block) => ReactNode
  /** `HH:MM` of the prayer a block starts after. */
  timeOf: (block: Block) => string
  /** Cells change one after the other. */
  inWaves: boolean
}

const nameOf = (row: PlanRow) => row.name.trim() || t('plans.points.newArea')

function Cell({
  cell,
  rows,
  order,
}: {
  cell: PlanCell
  rows: readonly PlanRow[]
  /** Its turn in the wave. */
  order: number
}) {
  const row = rows.find(({ key }) => key === cell.slot?.key)
  if (cell.kind === 'none') {
    return null
  }
  return (
    <span
      style={{ transitionDelay: `${order * 25}ms` }}
      className={cn(
        'flex min-h-13 flex-col justify-center rounded-[14px] px-3 transition-colors',
        row
          ? ['font-medium', SWATCH_FILL[row.swatch]]
          : 'text-sm text-muted-foreground',
        !row && cell.kind === 'focus' && 'border border-dashed',
      )}
    >
      <span className="truncate">
        {row ? nameOf(row) : t(`plans.calendar.${cell.kind}`)}
      </span>
      {cell.slot ? (
        <span className="text-[13px] font-normal whitespace-nowrap text-foreground/75">
          {duration(cell.slot.minutes)}
        </span>
      ) : null}
    </span>
  )
}

function Table({ days, rows, toggle, timeOf, inWaves }: CalendarViewProps) {
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{t('plans.schedule.caption')}</caption>
      <thead>
        <tr className="border-b">
          <td className="w-[11%]" />
          {days[0]?.cells.map(({ block }) => (
            <BlockHead key={block} block={block} time={timeOf(block)}>
              {toggle(block)}
            </BlockHead>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((day, row) => (
          <tr key={day.date} className="border-b last:border-b-0">
            <th scope="row" className="py-2.5 text-start font-normal">
              <span className="block font-medium">{weekdayName(day.date)}</span>
              <span className="block text-sm text-muted-foreground">
                {dayMonth(day.date)}
              </span>
            </th>
            {day.cells.map((cell, column) => (
              <td
                key={cell.block}
                className={cn(
                  'px-2 py-2.5 align-middle',
                  prayerBefore(cell.block) &&
                    'border-s-2 border-s-muted-foreground/30',
                )}
              >
                <Cell
                  cell={cell}
                  rows={rows}
                  order={inWaves ? row * 2 + column : 0}
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Phones: one day of the week at a time, chosen by its name. */
function DayByDay({
  days,
  rows,
  toggle,
  timeOf,
  today,
  inWaves,
}: CalendarViewProps & { today: string }) {
  const [picked, setPicked] = useState<string | null>(null)
  // A day mostly over has little to show: the next one is open instead.
  const chosen =
    days.find(({ date }) => date === picked) ??
    days.find(
      ({ cells }) =>
        cells.filter(({ kind }) => kind === 'over').length < cells.length / 2,
    ) ??
    days[0]
  if (!chosen) {
    return null
  }
  return (
    <div className="flex flex-col gap-5">
      <DayPicker
        days={days.map(({ date }) => date)}
        today={today}
        value={chosen.date}
        onChange={setPicked}
      />
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {chosen.cells.map((cell, index) => {
          const prayer = prayerBefore(cell.block)
          return (
            <li key={cell.block} className="flex flex-col gap-2.5">
              {prayer ? (
                <PrayerLine prayer={prayer} time={timeOf(cell.block)} />
              ) : null}
              <div className="grid grid-cols-[132px_minmax(0,1fr)] items-center gap-2">
                {toggle(cell.block)}
                <Cell cell={cell} rows={rows} order={inWaves ? index * 2 : 0} />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
