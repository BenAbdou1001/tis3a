import { useState } from 'react'
import type { ReactNode } from 'react'
import { Coffee, Target } from 'lucide-react'
import type { BlockSettingDto, Prayer, ScheduleMode } from '@tis3a/contracts'
import { Segmented } from '@/shared/components/common/Segmented'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { t } from '@/shared/i18n/t'
import {
  dayMonth,
  dayNumber,
  weekdayLetter,
  weekdayName,
} from '@/shared/lib/date'
import { PERIODS } from '@/shared/lib/periods'
import { SWATCH_BG, SWATCH_FILL } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useSaveBlocks } from '../api/mutations'
import { isPeriodFocus, planDays, switchPeriod } from '../lib/calendar'
import type { PlanCell, PlanDay } from '../lib/calendar'
import type { PlanNow, PlanRow, PreviewDay } from '../types'
import { PlanSection } from './PlanSection'

interface PlanCalendarProps {
  mode: ScheduleMode
  onModeChange: (mode: ScheduleMode) => void
  rows: readonly PlanRow[]
  points: Readonly<Record<string, number>>
  days: readonly PreviewDay[]
  blocks: readonly BlockSettingDto[]
  now: PlanNow
}

/** The week as the points leave it, by days and prayers. A prayer switches the time after it between focus and rest. */
export function PlanCalendar({
  mode,
  onModeChange,
  rows,
  points,
  days,
  blocks,
  now,
}: PlanCalendarProps) {
  const isDesktop = useIsDesktop()
  const save = useSaveBlocks()
  // What the user had when the page opened: switching a period twice gives it back.
  const [before] = useState(blocks)
  const ahead = planDays(
    days,
    blocks,
    mode === 'arrange'
      ? rows.map(({ key }) => ({ key, points: points[key] ?? 0 }))
      : null,
    now,
  )
  const times = days.find(({ date }) => date === ahead[0]?.date)?.prayers ?? []
  const toggle = (prayer: Prayer) => {
    const focus = isPeriodFocus(blocks, prayer)
    const Icon = focus ? Target : Coffee
    return (
      <button
        type="button"
        onClick={() => save.mutate(switchPeriod(blocks, before, prayer))}
        className="flex min-h-14 w-full flex-col items-start justify-center rounded-[14px] bg-background px-3.5 py-1.5 text-start transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="font-medium">
          <span className="sr-only">{t('plans.calendar.after')} </span>
          {t(`prayers.${prayer}`)}{' '}
          <span className="font-num text-sm font-normal text-muted-foreground max-lg:hidden">
            {times.find(({ name }) => name === prayer)?.time}
          </span>
        </span>{' '}
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Icon aria-hidden="true" className="size-3.5 shrink-0" />
          {t(focus ? 'settings.day.focus' : 'settings.day.rest')}
        </span>
      </button>
    )
  }
  return (
    <PlanSection
      title={t('plans.calendar.title')}
      hint={t('plans.calendar.hint')}
      action={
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
      }
    >
      {isDesktop ? (
        <Table days={ahead} rows={rows} toggle={toggle} />
      ) : (
        <DayByDay days={ahead} rows={rows} toggle={toggle} />
      )}
    </PlanSection>
  )
}

interface CalendarViewProps {
  days: readonly PlanDay[]
  rows: readonly PlanRow[]
  toggle: (prayer: Prayer) => ReactNode
}

const nameOf = (row: PlanRow) => row.name.trim() || t('plans.points.newArea')

/** The areas of a cell, in day order. */
const areasOf = (cell: PlanCell, rows: readonly PlanRow[]) =>
  cell.keys.flatMap((key) => rows.find((row) => row.key === key) ?? [])

function Cell({ cell, rows }: { cell: PlanCell; rows: readonly PlanRow[] }) {
  const areas = areasOf(cell, rows)
  if (areas.length === 0) {
    return (
      <span
        className={cn(
          'flex min-h-13 items-center rounded-[14px] px-3.5 text-sm text-muted-foreground',
          cell.kind === 'focus' && 'border border-dashed',
        )}
      >
        {t(`plans.calendar.${cell.kind}`)}
      </span>
    )
  }
  return (
    <span className="flex flex-col gap-1.5">
      {areas.map((row) => (
        <span
          key={row.key}
          className={cn(
            'flex items-center rounded-[14px] px-3.5 font-medium transition-colors',
            areas.length === 1 ? 'min-h-13' : 'min-h-9 text-sm',
            SWATCH_FILL[row.swatch],
          )}
        >
          <span className="truncate">{nameOf(row)}</span>
        </span>
      ))}
    </span>
  )
}

function Table({ days, rows, toggle }: CalendarViewProps) {
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{t('plans.schedule.caption')}</caption>
      <thead>
        <tr className="border-b">
          <td className="w-[13%]" />
          {PERIODS.map(({ prayer }) => (
            <th
              key={prayer}
              scope="col"
              className="px-1.5 pb-3 text-start font-normal"
            >
              {toggle(prayer)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((day) => (
          <tr key={day.date} className="border-b last:border-b-0">
            <th scope="row" className="py-2.5 text-start font-normal">
              <span className="block font-medium">{weekdayName(day.date)}</span>
              <span className="block text-sm text-muted-foreground">
                {dayMonth(day.date)}
              </span>
            </th>
            {day.cells.map((cell) => (
              <td key={cell.prayer} className="px-1.5 py-2.5 align-middle">
                <Cell cell={cell} rows={rows} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Phones: the week as a small map, one column a day, and the chosen day under it. */
function DayByDay({ days, rows, toggle }: CalendarViewProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const chosen = days.find(({ date }) => date === picked) ?? days[0]
  if (!chosen) {
    return null
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-1">
        {days.map((day) => (
          <button
            key={day.date}
            type="button"
            aria-pressed={day === chosen}
            aria-label={`${weekdayName(day.date)} ${dayMonth(day.date)}`}
            onClick={() => setPicked(day.date)}
            className="flex min-w-0 max-w-20 flex-1 flex-col gap-1 rounded-xl p-1 pt-1.5 pb-1.5 text-center text-xs focus-visible:outline-2 focus-visible:outline-ring aria-pressed:ring-2 aria-pressed:ring-primary"
          >
            <span aria-hidden="true" className="mb-1 flex flex-col leading-5">
              <span>{weekdayLetter(day.date)}</span>
              <span>{dayNumber(day.date)}</span>
            </span>
            {day.cells.map((cell) => {
              const areas = areasOf(cell, rows)
              return (
                <span
                  key={cell.prayer}
                  aria-hidden="true"
                  className="flex h-5 w-full gap-0.5"
                >
                  {areas.length === 0 ? (
                    <span className="flex-1 rounded-md bg-background" />
                  ) : (
                    areas.map((row) => (
                      <span
                        key={row.key}
                        className={cn(
                          'flex-1 rounded-md opacity-60',
                          SWATCH_BG[row.swatch],
                        )}
                      />
                    ))
                  )}
                </span>
              )
            })}
          </button>
        ))}
      </div>
      <h3 className="text-lg font-medium">
        {weekdayName(chosen.date)}{' '}
        <span className="text-sm font-normal text-muted-foreground">
          {dayMonth(chosen.date)}
        </span>
      </h3>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {chosen.cells.map((cell) => (
          <li
            key={cell.prayer}
            className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-2"
          >
            {toggle(cell.prayer)}
            <Cell cell={cell} rows={rows} />
          </li>
        ))}
      </ul>
    </div>
  )
}
