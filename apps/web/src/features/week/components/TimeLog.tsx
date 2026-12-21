import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { errorMessage, t } from '@/shared/i18n/t'
import { dayMonth, duration, hm, hmRange, weekdayName } from '@/shared/lib/date'
import { SWATCH_BG, SWATCH_TEXT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useFocusBands } from '../api/queries'
import type { WeekSession, WeekView } from '../types'

/** Height of one hour of the grid. */
const HOUR_PX = 28
/** The night band is compressed: one row per night session, in time order, each big enough to tap and label. */
const NIGHT_ROW_PX = 24
/** The least a session is drawn, and the least height it answers a tap or click on (WCAG 2.5.8). */
const MIN_BLOCK_PX = 6
/** A session shows its area from this height, and its task too from the second (FR-02). */
const AREA_LABEL_PX = 18
const TASK_LABEL_PX = 36
// The faint hatch of a focus block, from the primary token.
const HATCH =
  'bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--primary)_18%,transparent)_0_4px,transparent_4px_8px)]'

interface TimeLogProps {
  view: WeekView
  /** Opens Log work on a day; absent when the week cannot be logged into (not this week). */
  onLog?: (date: string) => void
  onOpenSession: (id: string) => void
}

const header =
  'h-13 flex-col justify-center gap-0 rounded-md px-0 text-xs font-medium text-muted-foreground'

const headerText = (date: string) => (
  <>
    <span className="truncate">{weekdayName(date)}</span>
    <span className="font-num">{Number(date.slice(8))}</span>
  </>
)

const sessionLabel = (session: WeekSession) => {
  const area = session.areaName ?? t('sessions.session.archivedArea')
  return t('week.timeLog.session', {
    what: session.taskTitle ? `${area} · ${session.taskTitle}` : area,
    range: hmRange(session.start, session.end),
    length: duration(session.minutes),
  })
}

/**
 * "سجل الوقت": seven day columns from the first hour before the week's earliest Fajr to 24:00, a night band above
 * only when a session starts earlier. Focus blocks are hatched bands behind, sessions solid blocks, prayers a thin line
 * with a dot. Phones (< 640 px) show one day at a time, picked with the day tabs.
 */
export function TimeLog({ view, onLog, onOpenSession }: TimeLogProps) {
  // The log never waits on the bands: they appear once loaded; a failure says so under the legend.
  const focusBands = useFocusBands(
    view.weekStart,
    view.days.at(-1)?.date ?? view.weekStart,
  )
  const bands = focusBands.data
  const todayIndex = view.isCurrent ? view.elapsedDays - 1 : -1
  // Phones open on today, else on the first day.
  const [selected, setSelected] = useState(
    view.days[Math.max(0, todayIndex)]?.date ?? view.weekStart,
  )
  const { start, end } = view.gridRange
  const span = end - start
  const bodyPx = (span / 60) * HOUR_PX
  const nightOf = (day: WeekView['days'][number]) =>
    day.sessions.filter((session) => session.start < start)
  const nightRows = Math.max(0, ...view.days.map((day) => nightOf(day).length))
  // Only when a session needs it (FR-01).
  const nightPx = nightRows > 0 ? nightRows * NIGHT_ROW_PX + 4 : 0
  const hours: number[] = []
  for (let minute = start; minute < end; minute += 120) {
    hours.push(minute)
  }
  const at = (minute: number) => `${((minute - start) / span) * 100}%`
  const canLog = (index: number) =>
    onLog !== undefined && index < view.elapsedDays
  const selectedIndex = view.days.findIndex((day) => day.date === selected)
  // The card's button logs on the day shown on a phone when it has started, else today.
  const logDate = canLog(selectedIndex) ? selected : view.days[todayIndex]?.date

  const block = (
    session: WeekSession,
    top: string,
    height: string,
    px: number,
  ) => (
    <button
      key={session.id}
      type="button"
      aria-label={sessionLabel(session)}
      onClick={() => onOpenSession(session.id)}
      className={cn(
        // No overflow-hidden: the ::before hit area reaches past a short block (labels truncate on their own).
        'absolute inset-x-0.5 z-[2] rounded-sm px-1 text-start hover:z-[3] hover:brightness-95 focus-visible:z-[3] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
        "before:absolute before:inset-x-0 before:top-1/2 before:h-6 before:min-h-full before:-translate-y-1/2 before:content-['']",
        session.swatch
          ? [SWATCH_BG[session.swatch], SWATCH_TEXT[session.swatch]]
          : 'bg-muted-foreground text-background',
      )}
      style={{ top, height: `max(${height}, ${MIN_BLOCK_PX}px)` }}
    >
      {px >= AREA_LABEL_PX ? (
        <span className="block truncate pt-0.5 text-xs leading-4 font-medium">
          {session.areaName ?? t('sessions.session.archivedArea')}
        </span>
      ) : null}
      {px >= TASK_LABEL_PX && session.taskTitle ? (
        <span className="block truncate text-xs leading-4 opacity-90">
          {session.taskTitle}
        </span>
      ) : null}
    </button>
  )

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-medium">{t('week.timeLog.title')}</h2>
        {onLog && logDate ? (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => onLog(logDate)}
          >
            <Plus aria-hidden="true" />
            {t('week.timeLog.log')}
          </Button>
        ) : null}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-2.5 w-3.5 rounded-sm bg-muted-foreground"
          />
          {t('week.timeLog.legend.session')}
        </li>
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn('h-2.5 w-3.5 rounded-sm', HATCH)}
          />
          {t('week.timeLog.legend.focus')}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-0.5 w-3.5 bg-foreground/40" />
          {t('week.timeLog.legend.prayer')}
        </li>
      </ul>
      {focusBands.error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground"
        >
          <p>{errorMessage(focusBands.error)}</p>
          <Button
            variant="link"
            className="min-h-11 px-0 text-xs"
            onClick={() => void focusBands.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : null}
      <ToggleGroup
        type="single"
        // Radix defaults to ltr without a provider: arrow keys must follow the Arabic reading order.
        dir="rtl"
        variant="outline"
        spacing={1}
        value={selected}
        aria-label={t('week.timeLog.days')}
        onValueChange={(next) => (next ? setSelected(next) : undefined)}
        // Phones only: 4 + 3 days, so each tab stays at least 44 px wide from 320 px.
        className="grid w-full grid-cols-4 gap-1 sm:hidden"
      >
        {view.days.map((day, index) => (
          <ToggleGroupItem
            key={day.date}
            value={day.date}
            aria-label={
              index === todayIndex
                ? t('week.timeLog.today', { day: weekdayName(day.date) })
                : `${weekdayName(day.date)} ${dayMonth(day.date)}`
            }
            className={cn(
              'h-13 min-w-11 flex-col gap-0.5 rounded-lg px-0 text-xs data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground',
              index === todayIndex && 'border-muted-foreground',
            )}
          >
            <span className="text-xs text-muted-foreground">
              {weekdayName(day.date)}
            </span>
            <span className="text-sm font-medium">
              {Number(day.date.slice(8))}
            </span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="flex">
        {/* The hour axis, at the start side. */}
        <div aria-hidden="true" className="w-11 shrink-0">
          <div className="h-13" />
          <div
            className="relative text-xs text-muted-foreground"
            style={{ height: bodyPx + nightPx }}
          >
            {nightPx > 0 ? (
              <span className="absolute start-0 top-0.5">
                {t('week.timeLog.night')}
              </span>
            ) : null}
            {hours.map((minute) => (
              <span
                key={minute}
                className="absolute start-0 -translate-y-1/2 font-num"
                style={{
                  top: nightPx + ((minute - start) / 60) * HOUR_PX,
                }}
              >
                {hm(minute)}
              </span>
            ))}
          </div>
        </div>
        {view.days.map((day, index) => {
          const future = index >= view.elapsedDays
          const empty = day.sessions.length === 0
          const name = `${weekdayName(day.date)} ${dayMonth(day.date)}`
          return (
            <div
              key={day.date}
              data-day={day.date}
              className={cn(
                'flex min-w-0 flex-1 flex-col border-s',
                // Future days with nothing in them stay narrow and short (FR-03).
                future && empty && 'sm:flex-[0.5]',
                index === todayIndex && 'bg-primary/5',
                day.date !== selected && 'max-sm:hidden',
              )}
            >
              {onLog ? (
                // This week: started days log work there, days ahead are disabled (FR-05).
                <Button
                  variant="ghost"
                  disabled={!canLog(index)}
                  aria-label={
                    canLog(index)
                      ? t('week.timeLog.logDay', { day: name })
                      : undefined
                  }
                  onClick={() => onLog(day.date)}
                  className={cn(header, index === todayIndex && 'text-primary')}
                >
                  {headerText(day.date)}
                </Button>
              ) : (
                <div className={cn(header, 'flex items-center')}>
                  {headerText(day.date)}
                </div>
              )}
              {future && empty ? (
                <p className="py-2 text-center text-xs text-muted-foreground">
                  {t('week.timeLog.ahead')}
                </p>
              ) : (
                <>
                  {nightPx > 0 ? (
                    <div
                      data-night=""
                      className="relative shrink-0 border-b border-dashed bg-muted"
                      style={{ height: nightPx }}
                    >
                      {nightOf(day).map((session, row) =>
                        block(
                          session,
                          `${2 + row * NIGHT_ROW_PX}px`,
                          `${NIGHT_ROW_PX - 4}px`,
                          NIGHT_ROW_PX - 4,
                        ),
                      )}
                    </div>
                  ) : null}
                  <div className="relative" style={{ height: bodyPx }}>
                    {hours.map((minute) => (
                      <span
                        key={minute}
                        aria-hidden="true"
                        className="absolute inset-x-0 h-px bg-border/60"
                        style={{ top: at(minute) }}
                      />
                    ))}
                    {(bands?.[day.date] ?? [])
                      .filter((band) => band.end > start)
                      .map((band) => (
                        <span
                          key={band.block}
                          aria-hidden="true"
                          data-focus-band={band.block}
                          className={cn(
                            'absolute inset-x-0.5 rounded-sm',
                            HATCH,
                          )}
                          style={{
                            top: at(Math.max(band.start, start)),
                            height: `${((band.end - Math.max(band.start, start)) / span) * 100}%`,
                          }}
                        />
                      ))}
                    {day.prayers.map((prayer) => (
                      <span
                        key={prayer.name}
                        aria-hidden="true"
                        data-prayer={prayer.name}
                        className="absolute inset-x-0 z-[1] h-px bg-foreground/35"
                        style={{ top: at(prayer.minute) }}
                      >
                        <span className="absolute -top-0.5 start-0 size-[5px] rounded-full bg-foreground/55" />
                      </span>
                    ))}
                    {empty ? (
                      <p className="absolute inset-x-0 top-2 text-center text-xs text-muted-foreground">
                        {t('week.timeLog.nothing')}
                      </p>
                    ) : null}
                    {day.sessions
                      .filter((session) => session.start >= start)
                      .map((session) =>
                        block(
                          session,
                          at(session.start),
                          `${(Math.min(session.minutes, end - session.start) / span) * 100}%`,
                          (session.minutes / 60) * HOUR_PX,
                        ),
                      )}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>
      {/* Screen readers: the same sessions as a list per day (FR-06). */}
      <div className="sr-only">
        <h3>{t('week.timeLog.list')}</h3>
        <ul>
          {view.days.map((day, index) => (
            <li key={day.date}>
              {weekdayName(day.date)} {dayMonth(day.date)}
              {day.prayers.length > 0
                ? ` · ${day.prayers
                    .map(
                      (prayer) =>
                        `${t(`prayers.${prayer.name}`)} ${hm(prayer.minute)}`,
                    )
                    .join(t('common.listSeparator'))}`
                : null}
              {day.sessions.length === 0
                ? ` · ${t(index >= view.elapsedDays ? 'week.timeLog.ahead' : 'week.timeLog.nothing')}`
                : null}
              <ul>
                {day.sessions.map((session) => (
                  <li key={session.id}>{sessionLabel(session)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
