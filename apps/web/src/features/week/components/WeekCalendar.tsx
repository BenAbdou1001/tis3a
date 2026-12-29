import type { Block, Prayer } from '@tis3a/contracts'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { BlockHead } from '@/shared/components/common/BlockHead'
import { DayPicker } from '@/shared/components/common/DayPicker'
import { PrayerLine } from '@/shared/components/common/PrayerLine'
import { Button } from '@/shared/components/ui/button'
import { useIsDesktop } from '@/shared/hooks/use-is-desktop'
import { useReplay } from '@/shared/hooks/use-replay'
import { t } from '@/shared/i18n/t'
import { prayerBefore } from '@/shared/lib/blocks'
import { dayMonth, duration, hm, weekdayName } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { aheadFrom, dayCells, weekColumns } from '../lib/calendar'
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

/** The week by days and blocks, before and after each prayer: what was done and what is planned. Phones show one day. */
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
  const columns = weekColumns(view.days)
  const rows = view.days.map((day): Row => {
    const isToday = day.date === clock.today
    return {
      day,
      isToday,
      isBlank: day.date < clock.today && day.sessions.length === 0,
      logged: day.sessions.reduce((sum, { minutes }) => sum + minutes, 0),
      cells: dayCells(day, clock, columns),
      cell: (cell) => {
        const key = `${day.date}:${cell.block}`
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
                name: cell.block,
                block: view.isCurrent ? cell.ahead : null,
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
      data-guide="times"
      aria-label={t('week.calendar.label')}
      className="rounded-[24px] bg-card p-5 lg:px-7 lg:py-6"
    >
      {isDesktop ? (
        <Table rows={rows} columns={columns} head={head} onLog={log} />
      ) : (
        <DayByDay rows={rows} today={clock.today} onLog={log} />
      )}
    </section>
  )
}

const timeOf = (day: WeekDay | undefined, prayer: Prayer | null) => {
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
  columns,
  head,
  onLog,
}: {
  rows: Row[]
  columns: Block[]
  head: Row | undefined
  onLog?: (date: string) => void
}) {
  return (
    <table className="w-full table-fixed border-collapse">
      <thead>
        <tr className="border-b text-start">
          <td className="w-[11%] pe-2 pb-3 align-bottom">
            <Legend className="flex-col" />
          </td>
          {columns.map((block) => (
            <BlockHead
              key={block}
              block={block}
              time={timeOf(head?.day, prayerBefore(block))}
            >
              <span className="text-sm">{t(`blocks.${block}`)}</span>
            </BlockHead>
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
              <td colSpan={columns.length} className="px-2 py-3">
                <Nothing date={row.day.date} onLog={onLog} />
              </td>
            ) : (
              row.cells.map((cell) => (
                <td
                  key={cell.block}
                  className={cn(
                    'h-26 px-2 py-3 align-middle',
                    prayerBefore(cell.block) &&
                      'border-s-2 border-s-muted-foreground/30',
                  )}
                >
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

/** Phones: one day of the week at a time, chosen by its name. */
function DayByDay({
  rows,
  today,
  onLog,
}: {
  rows: Row[]
  today: string
  onLog?: (date: string) => void
}) {
  const [picked, setPicked] = useState<string | null>(null)
  const row =
    rows.find(({ day }) => day.date === picked) ??
    rows.find(({ isToday }) => isToday) ??
    rows[0]
  const chosen = useReplay<HTMLDivElement>(
    row?.day.date,
    row ? rows.indexOf(row) : undefined,
  )
  if (!row) {
    return null
  }
  const { date } = row.day
  return (
    <div className="flex flex-col gap-6">
      <DayPicker
        days={rows.map(({ day }) => day.date)}
        today={today}
        value={date}
        onChange={setPicked}
      />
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
            {row.cells.map((cell) => {
              const prayer = prayerBefore(cell.block)
              return (
                <li key={cell.block} className="flex flex-col gap-2.5">
                  {prayer ? (
                    <PrayerLine
                      prayer={prayer}
                      time={timeOf(row.day, prayer)}
                    />
                  ) : null}
                  {cell.lines.length > 0 ? (
                    <div className="grid min-h-14 grid-cols-[88px_minmax(0,1fr)] items-center gap-3">
                      <span className="text-sm">
                        {t(`blocks.${cell.block}`)}
                      </span>
                      {row.cell(cell)}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
        <Legend className="pt-2" />
      </div>
    </div>
  )
}
