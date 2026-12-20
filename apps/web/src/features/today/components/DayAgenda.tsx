import { ChevronDown, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { HabitState } from '@/shared/components/common/HabitState'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration, hm, hmRange } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { nextPrayer, toAgenda, whereIsNow } from '../lib/now'
import type {
  AgendaRow,
  TodayArea,
  TodayBlock,
  TodayHabit,
  TodaySession,
  TodayView,
} from '../types'

interface DayAgendaProps {
  view: TodayView
  minute: number
  areas: TodayArea[]
  onBlock: (block: TodayBlock) => void
  onSession: (id: string) => void
  onLogEarlier: () => void
  /** A habit's check (habits feature), the same control as on the habits card. */
  habitCheck: (habit: TodayHabit) => ReactNode
}

const GUTTER = 'grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3'

/** "بقية يومك": the blocks between the prayers, the prayers as anchors, a now line, the past folded into one row. */
export function DayAgenda({
  view,
  minute,
  areas,
  onBlock,
  onSession,
  onLogEarlier,
  habitCheck,
}: DayAgendaProps) {
  const [showPast, setShowPast] = useState(false)
  const agenda = toAgenda(view, minute)
  const now = whereIsNow(view, minute)
  const next = nextPrayer(view, minute)
  const row = (r: AgendaRow) =>
    r.kind === 'block' ? (
      <BlockGroup
        key={r.block.name}
        block={r.block}
        sessions={r.sessions}
        habits={view.habits.filter((h) => h.block === r.block.name)}
        minute={minute}
        areas={areas}
        onOpen={() => onBlock(r.block)}
        onSession={onSession}
        habitCheck={habitCheck}
      />
    ) : (
      <PrayerRow
        key={r.prayer.name}
        name={t(`prayers.${r.prayer.name}`)}
        minute={r.prayer.minute}
        isNow={now.kind === 'prayer' && now.prayer.name === r.prayer.name}
        nowMinute={minute}
        left={next?.prayer.name === r.prayer.name ? next.minutesLeft : null}
      />
    )

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-base font-medium">{t('today.agenda.title')}</h2>
          <p className="text-xs text-muted-foreground">
            {t('today.agenda.hint')}
          </p>
        </div>
        <Button variant="ghost" className="min-h-11" onClick={onLogEarlier}>
          <Plus aria-hidden="true" />
          {t('today.agenda.logEarlier')}
        </Button>
      </div>
      {agenda.past.length > 0 ? (
        <div className="flex flex-col">
          <Button
            variant="ghost"
            aria-expanded={showPast}
            aria-controls="today-agenda-past"
            className="h-auto min-h-11 justify-between text-start whitespace-normal text-muted-foreground"
            onClick={() => setShowPast((open) => !open)}
          >
            {t('today.agenda.earlier', {
              sessions: t('today.agenda.sessions', {
                count: agenda.pastSessions,
              }),
              length: duration(agenda.pastMinutes),
            })}
            <ChevronDown
              aria-hidden="true"
              className={cn('transition-transform', showPast && 'rotate-180')}
            />
          </Button>
          {showPast ? (
            <ol
              id="today-agenda-past"
              className="m-0 flex list-none flex-col p-0 opacity-85"
            >
              {agenda.past.map(row)}
            </ol>
          ) : null}
        </div>
      ) : null}
      {agenda.ahead.length > 0 ? (
        <ol className="m-0 flex list-none flex-col p-0">
          {agenda.ahead.map(row)}
        </ol>
      ) : null}
      {agenda.ahead.some((r) => r.kind === 'block') ? null : (
        <p className="text-sm text-muted-foreground">
          {t('today.agenda.done')}
        </p>
      )}
    </section>
  )
}

function NowLine({ minute }: { minute: number }) {
  return (
    <div className="flex items-center gap-2 py-1">
      <span className="rounded bg-primary px-1.5 text-xs tabular-nums font-medium text-primary-foreground">
        {t('today.agenda.now', { time: hm(minute) })}
      </span>
      <span
        aria-hidden="true"
        className="h-0.5 flex-1 rounded-full bg-primary"
      />
    </div>
  )
}

interface PrayerRowProps {
  name: string
  minute: number
  isNow: boolean
  nowMinute: number
  /** Minutes to it when it is the next prayer. */
  left: number | null
}

function PrayerRow({ name, minute, isNow, nowMinute, left }: PrayerRowProps) {
  return (
    <li className={cn(GUTTER, 'items-center py-1')}>
      <span className="font-num text-xs font-medium">{hm(minute)}</span>
      <span className="flex items-center gap-2.5">
        <span className="text-sm font-medium">{name}</span>
        {left !== null ? (
          <span className="text-xs text-primary">
            {t('today.inTime', { time: duration(left) })}
          </span>
        ) : null}
        {isNow ? (
          <span className="flex-1">
            <NowLine minute={nowMinute} />
          </span>
        ) : (
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
        )}
      </span>
    </li>
  )
}

interface BlockGroupProps {
  block: TodayBlock
  sessions: TodaySession[]
  /** Habit slices at their fixed time (FR-03, W4.1). */
  habits: TodayHabit[]
  minute: number
  areas: TodayArea[]
  onOpen: () => void
  onSession: (id: string) => void
  habitCheck: (habit: TodayHabit) => ReactNode
}

function BlockGroup({
  block,
  sessions,
  habits,
  minute,
  areas,
  onOpen,
  onSession,
  habitCheck,
}: BlockGroupProps) {
  const isNow = block.start <= minute && minute < block.end
  const area =
    block.type === 'focus' && block.areaId
      ? areas.find((a) => a.id === block.areaId)
      : undefined
  const name = t(`blocks.${block.name}`)
  // Sessions and habit slices at their start time, the now line among them.
  const items = [
    ...sessions.map((session) => ({
      at: session.start,
      node: (
        <SessionRow
          key={session.id}
          session={session}
          areas={areas}
          onOpen={() => onSession(session.id)}
        />
      ),
    })),
    ...habits.map((habit) => ({
      at: habit.start,
      node: (
        <div
          key={habit.id}
          className="flex min-h-11 flex-wrap items-center gap-x-1 ps-2"
        >
          <span className="w-10 shrink-0 font-num text-xs text-muted-foreground">
            {hm(habit.start)}
          </span>
          {habitCheck(habit)}
          <Dot swatch={habit.swatch} className="size-2" />
          {/* Wraps rather than truncates: "· عادة · 30 د" is what tells a habit from a session. */}
          <span className="min-w-0 flex-1 text-sm">
            {t('today.agenda.habit', {
              habit: habit.name,
              length: duration(habit.minutes),
            })}
          </span>
          <HabitState habit={habit} quiet />
        </div>
      ),
    })),
    ...(isNow
      ? [{ at: minute, node: <NowLine key="now" minute={minute} /> }]
      : []),
  ].sort((a, b) => a.at - b.at)

  return (
    <li className={cn(GUTTER, 'py-1.5')}>
      <span className="pt-3 font-num text-xs text-muted-foreground">
        {hm(block.start)}
      </span>
      <div
        data-current={isNow || undefined}
        className={cn(
          'min-w-0 rounded-xl border-s-[3px]',
          isNow
            ? 'border-primary bg-primary/5'
            : block.type === 'focus'
              ? 'border-primary/40'
              : 'border-border',
        )}
      >
        <button
          type="button"
          aria-label={t('today.agenda.blockLabel', {
            block: name,
            range: hmRange(block.start, block.end),
          })}
          onClick={onOpen}
          className="flex min-h-11 w-full flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-xl px-3 py-2 text-start hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="text-sm font-medium">{name}</span>
          <span className="ms-auto flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            {area ? (
              <>
                <Dot swatch={area.swatch} className="size-2" />
                <span className="text-foreground">{area.name}</span>
              </>
            ) : block.type === 'focus' ? (
              t('today.agenda.focusTime')
            ) : (
              t('today.agenda.rest')
            )}
          </span>
        </button>
        {items.length > 0 ? (
          <div className="flex flex-col px-1.5 pb-1.5">
            {items.map(({ node }) => node)}
          </div>
        ) : null}
      </div>
    </li>
  )
}

function SessionRow({
  session,
  areas,
  onOpen,
}: {
  session: TodaySession
  areas: TodayArea[]
  onOpen: () => void
}) {
  const swatch = areas.find((a) => a.id === session.areaId)?.swatch
  const area = session.areaName ?? t('today.agenda.archivedArea')
  return (
    <button
      type="button"
      aria-label={t('today.agenda.session', {
        area,
        time: hm(session.start),
        length: duration(session.minutes),
      })}
      onClick={onOpen}
      className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-start hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="w-10 shrink-0 font-num text-xs text-muted-foreground">
        {hm(session.start)}
      </span>
      {swatch ? <Dot swatch={swatch} className="size-2" /> : null}
      <span className="min-w-0 flex-1 truncate text-sm">
        {area}
        {session.taskTitle ? (
          <span className="text-muted-foreground"> · {session.taskTitle}</span>
        ) : null}
      </span>
      <span className="shrink-0 text-xs text-muted-foreground">
        {duration(session.minutes)}
      </span>
    </button>
  )
}
