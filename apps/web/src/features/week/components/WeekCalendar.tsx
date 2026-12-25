import type { Prayer } from '@tis3a/contracts'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { useReplay } from '@/shared/hooks/use-replay'
import { t } from '@/shared/i18n/t'
import {
  dayMonth,
  dayNumber,
  duration,
  hm,
  weekdayLetter,
  weekdayName,
} from '@/shared/lib/date'
import { PERIODS } from '@/shared/lib/periods'
import { SWATCH_BG, SWATCH_LINE } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { aheadFrom, dayCells } from '../lib/calendar'
import type { Cell } from '../lib/calendar'
import type { WeekClock, WeekDay, WeekPeriodInput, WeekView } from '../types'
import { CalendarCell } from './CalendarCell'

interface WeekCalendarProps {
  view: WeekView
  clock: WeekClock
  /** The area in view: its cells stand out. */
  activeAreaId: string | null
  /** What a cell opens (today feature). */
  period: (input: WeekPeriodInput) => ReactNode
  onSession: (id: string) => void
  onLog: (date: string) => void
}

interface Row {
  day: WeekDay
  isToday: boolean
  /** Over, with no work in it. */
  isBlank: boolean
  logged: number
  cells: Cell[]
  cell: (cell: Cell) => ReactNode
}

/** The week by days and prayers: what was done and what is planned. Phones pick a day on a small map of the week. */
export function WeekCalendar({
  view,
  clock,
  activeAreaId,
  period,
  onSession,
  onLog,
}: WeekCalendarProps) {
  const isDesktop = useIsDesktop()
  const [opened, setOpened] = useState<string | null>(null)
  const rows = view.days.map((day): Row => {
    const isToday = day.date === clock.today
    return {
      day,
      isToday,
      isBlank: day.date < clock.today && day.sessions.length === 0,
      logged: day.sessions.reduce((sum, { minutes }) => sum + minutes, 0),
      cells: dayCells(day, clock),
      cell: (cell) => {
        const key = `${day.date}:${cell.prayer}`
        return (
          <CalendarCell
            date={day.date}
            cell={cell}
            areas={view.allAreas}
            activeAreaId={activeAreaId}
            canPlan={view.isCurrent}
            open={opened === key}
            onOpenChange={(open) => setOpened(open ? key : null)}
            panel={() =>
              period({
                date: day.date,
                prayer: cell.prayer,
                blocks: view.isCurrent ? cell.blocks : [],
                minute: aheadFrom(day.date, clock),
                areas: view.allAreas,
                sessions: cell.sessions,
                onSession: (id) => {
                  setOpened(null)
                  onSession(id)
                },
                onLog:
                  view.isCurrent && cell.begun
                    ? () => {
                        setOpened(null)
                        onLog(day.date)
                      }
                    : undefined,
              })
            }
          />
        )
      },
    }
  })
  // The times of today, else of the first day: they move by a minute or two over a week.
  const head = rows.find((row) => row.isToday) ?? rows[0]
  const log = view.isCurrent ? onLog : undefined
  return (
    <section
      aria-label={t('week.calendar.label')}
      className="rounded-[24px] bg-card p-5 lg:px-7 lg:py-6"
    >
      {isDesktop ? (
        <Table rows={rows} head={head} onLog={log} />
      ) : (
        <DayByDay
          rows={rows}
          activeAreaId={activeAreaId}
          view={view}
          onLog={log}
        />
      )}
    </section>
  )
}

const timeOf = (day: WeekDay | undefined, prayer: Prayer) => {
  const minute = day?.prayers.find(({ name }) => name === prayer)?.minute
  return minute === undefined ? '' : hm(minute)
}

function Legend({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex gap-x-5 gap-y-1.5 text-[13px] font-normal text-muted-foreground',
        className,
      )}
    >
      <span className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-3.5 rounded-sm bg-muted-foreground/35"
        />
        {t('week.calendar.done')}
      </span>
      <span className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-3.5 rounded-sm border-[1.5px] border-muted-foreground/60"
        />
        {t('week.calendar.planned')}
      </span>
    </div>
  )
}

function Nothing({
  date,
  onLog,
}: {
  date: string
  onLog?: (date: string) => void
}) {
  return (
    <div className="flex min-h-20 flex-wrap items-center gap-x-6 text-sm text-muted-foreground">
      {t('week.calendar.nothing')}
      {onLog ? (
        <Button
          variant="ghost"
          className="min-h-11 text-primary"
          aria-label={t('week.calendar.logDay', { day: weekdayName(date) })}
          onClick={() => onLog(date)}
        >
          <Plus aria-hidden="true" />
          {t('week.calendar.log')}
        </Button>
      ) : null}
    </div>
  )
}

function Table({
  rows,
  head,
  onLog,
}: {
  rows: Row[]
  head: Row | undefined
  onLog?: (date: string) => void
}) {
  return (
    <table className="w-full table-fixed border-collapse">
      <thead>
        <tr className="border-b text-start">
          <td className="w-[12%] px-3 pb-4 align-top">
            <Legend className="flex-col" />
          </td>
          {PERIODS.map(({ prayer }, index) => (
            <th
              key={prayer}
              scope="col"
              className={cn(
                'px-2 pb-4 text-start align-top font-medium',
                // Mornings hold the longest work, the night the least.
                ['w-[21%]', 'w-[21%]', 'w-[17%]', 'w-[17%]', 'w-[12%]'][index],
              )}
            >
              <span className="block ps-3.5">{t(`prayers.${prayer}`)}</span>
              <span className="block ps-3.5 text-[13px] font-normal text-muted-foreground">
                <span className="font-num">{timeOf(head?.day, prayer)}</span>
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.day.date}
            className={cn(
              'border-b last:border-b-0',
              row.isToday &&
                'bg-primary/6 [&>:first-child]:rounded-s-2xl [&>:last-child]:rounded-e-2xl',
            )}
          >
            <th scope="row" className="px-3 py-3 text-start font-normal">
              <span
                className={cn(
                  'block font-medium',
                  row.isToday && 'text-primary',
                )}
              >
                {row.isToday
                  ? t('week.calendar.today')
                  : weekdayName(row.day.date)}
              </span>
              <span className="block text-sm text-muted-foreground">
                {row.logged > 0 ? duration(row.logged) : dayMonth(row.day.date)}
              </span>
            </th>
            {row.isBlank ? (
              <td colSpan={PERIODS.length} className="px-2 py-3">
                <Nothing date={row.day.date} onLog={onLog} />
              </td>
            ) : (
              row.cells.map((cell) => (
                <td key={cell.prayer} className="h-26 px-2 py-3 align-middle">
                  {row.cell(cell)}
                </td>
              ))
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Phones: the week as a small map, one column a day, and the chosen day under it. */
function DayByDay({
  rows,
  view,
  activeAreaId,
  onLog,
}: {
  rows: Row[]
  view: WeekView
  activeAreaId: string | null
  onLog?: (date: string) => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const row =
    rows.find(({ day }) => day.date === picked) ??
    rows.find(({ isToday }) => isToday) ??
    rows[0]
  const chosen = useReplay<HTMLDivElement>(row?.day.date)
  if (!row) {
    return null
  }
  const { date } = row.day
  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-1">
        <div
          aria-hidden="true"
          className="flex flex-col justify-end gap-1 pe-1 pb-1.5 text-xs text-muted-foreground"
        >
          {PERIODS.map(({ prayer }) => (
            <span key={prayer} className="flex h-7 items-center">
              {t(`prayers.${prayer}`)}
            </span>
          ))}
        </div>
        {rows.map(({ day, isToday, cells }) => (
          <button
            key={day.date}
            type="button"
            aria-pressed={day.date === date}
            aria-label={`${weekdayName(day.date)} ${dayMonth(day.date)}`}
            onClick={() => setPicked(day.date)}
            className="flex min-w-0 flex-1 flex-col gap-1 rounded-xl p-1 pt-1.5 pb-1.5 text-center text-xs focus-visible:outline-2 focus-visible:outline-ring aria-pressed:ring-2 aria-pressed:ring-primary"
          >
            <span
              aria-hidden="true"
              className={cn(
                'mb-1 flex flex-col leading-5',
                isToday && 'font-medium text-primary',
              )}
            >
              <span>{weekdayLetter(day.date)}</span>
              <span>{dayNumber(day.date)}</span>
            </span>
            {cells.map((cell) => (
              <MapCell
                key={cell.prayer}
                cell={cell}
                view={view}
                activeAreaId={activeAreaId}
              />
            ))}
          </button>
        ))}
      </div>
      <div ref={chosen} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="text-lg font-medium">
            {row.isToday
              ? t('week.calendar.todayIs', { day: weekdayName(date) })
              : weekdayName(date)}
          </h2>
          <span className="text-sm text-muted-foreground">
            {row.logged > 0
              ? t('week.calendar.logged', { length: duration(row.logged) })
              : dayMonth(date)}
          </span>
        </div>
        {row.isBlank ? (
          <Nothing date={date} onLog={onLog} />
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {row.cells.map((cell) => (
              <li
                key={cell.prayer}
                className="grid min-h-14 grid-cols-[64px_minmax(0,1fr)] items-center gap-3"
              >
                <span className="flex flex-col items-start">
                  <span className="font-medium">
                    {t(`prayers.${cell.prayer}`)}
                  </span>
                  <span className="font-num text-xs text-muted-foreground">
                    {timeOf(row.day, cell.prayer)}
                  </span>
                </span>
                {row.cell(cell)}
              </li>
            ))}
          </ul>
        )}
        <Legend className="pt-2" />
      </div>
    </div>
  )
}

/** A period on the map: the colours of its areas only, the words are in the list under it. */
function MapCell({
  cell,
  view,
  activeAreaId,
}: {
  cell: Cell
  view: WeekView
  activeAreaId: string | null
}) {
  const marks = cell.lines.flatMap((line) => {
    const area =
      'areaId' in line
        ? view.allAreas.find(({ id }) => id === line.areaId)
        : undefined
    return area ? [{ area, kind: line.kind }] : []
  })
  return (
    <span aria-hidden="true" className="flex h-7 w-full gap-0.5">
      {marks.length === 0 ? (
        <span className="flex-1 rounded-md bg-background" />
      ) : (
        marks.map(({ area, kind }) => (
          <span
            key={`${kind}-${area.id}`}
            className={cn(
              'flex-1 rounded-md',
              kind === 'done'
                ? [SWATCH_BG[area.swatch], 'opacity-75']
                : ['border-2', SWATCH_LINE[area.swatch]],
              activeAreaId !== null && activeAreaId !== area.id && 'opacity-25',
            )}
          />
        ))
      )}
    </span>
  )
}
