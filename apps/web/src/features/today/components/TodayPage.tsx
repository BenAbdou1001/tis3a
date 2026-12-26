import type { Block } from '@tis3a/contracts'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { useNow } from '@/shared/hooks/use-now'
import { errorMessage, t } from '@/shared/i18n/t'
import { weekLength } from '@/shared/lib/week'
import { useFirstWeekStore } from '@/shared/stores/first-week-store'
import type { EveningGuide, FirstWeek } from '@/shared/stores/first-week-store'
import {
  useFirstWeekGuide,
  usePlannedNext,
  useToday,
  useTodayAreas,
  useTodayTasks,
  useWrapUp,
} from '../api/queries'
import { useMorning } from '../hooks/use-morning'
import { offeredAreas } from '../lib/areas'
import { dayPlan } from '../lib/day'
import { DAY, GRID, REST, TOP } from '../lib/layout'
import type { Length } from '../lib/length'
import { localMinute } from '../lib/now'
import { divisionOf, partAt } from '../lib/parts'
import type {
  TodayArea,
  TodayBlock,
  TodayEvening,
  TodayHabit,
  TodayLogBlock,
  TodayMorning,
} from '../types'
import { DayColumn } from './DayColumn'
import { DayWalk } from './DayWalk'
import { FirstSessionGuide } from './FirstSessionGuide'
import { FirstWeekCard } from './FirstWeekCard'
import { MorningGuide } from './MorningGuide'
import type { MorningMoment } from './MorningGuide'
import { PeriodPanel } from './PeriodPanel'
import { TimerCard } from './TimerCard'
import { TodaySkeleton } from './TodaySkeleton'
import { WeekDoneCard } from './WeekDoneCard'
import { WrapUpCard } from './WrapUpCard'

interface TodayPageProps {
  /** The log work dialog (sessions feature); `block` when opened from a block of today. */
  logWork: (block: TodayLogBlock | undefined, onClose: () => void) => ReactNode
  /** The dialog of one of today's sessions (sessions feature). */
  session: (id: string, onClose: () => void) => ReactNode
  /** The finish question after a stop (sessions feature). */
  finishQuestion: ReactNode
  /** The notes card (notes feature): of the area being worked on, or of every area. */
  notes: (areas: TodayArea[], areaId: string | null) => ReactNode
  /** The habits card (habits feature). */
  habits: (habits: TodayHabit[]) => ReactNode
  /** The day's end: today's review from Maghrib on, before it yesterday when it was left open (close feature). */
  evening: (day: TodayEvening, guide: EveningGuide) => ReactNode
  /** The first morning after joining, or after days away: the sky that opens the day (close feature). */
  morning: (day: TodayMorning, onEnd: (isEmpty: boolean) => void) => ReactNode
  /** The share image of the week just wrapped up (wrapup feature). */
  weekShare: (weekStart: string, onClose: () => void) => ReactNode
}

type Opened =
  // The name only: the block itself is read from the query, so a change shows at once.
  | { kind: 'block'; name: Block }
  | { kind: 'log'; block?: TodayLogBlock }
  | { kind: 'session'; id: string }
  | { kind: 'week'; weekStart: string }
  | null

const isMorning = (moment: FirstWeek['today']): moment is MorningMoment =>
  moment === 'morning' ||
  moment === 'small' ||
  moment === 'back' ||
  moment === 'change' ||
  moment === 'tonight'

/** Today, the work desk: the timer with the areas, the day around the prayers, notes and habits. */
export function TodayPage({
  logWork,
  session,
  finishQuestion,
  notes,
  habits,
  evening,
  morning,
  weekShare,
}: TodayPageProps) {
  const today = useToday()
  const areas = useTodayAreas()
  const tasks = useTodayTasks()
  const { owner, name, first, isDue } = useFirstWeekGuide(today.data?.date)
  const plannedNext = usePlannedNext(
    today.data?.date,
    today.data?.hasPlan ?? true,
  )
  const update = useFirstWeekStore((state) => state.update)
  const move = useCallback(
    (patch: Partial<FirstWeek>) => {
      if (owner) {
        update(owner, patch)
      }
    },
    [owner, update],
  )
  const { due, done, weekStart, weekEnd } = useWrapUp(today.data?.date)
  // One guide at a time: the first close goes before the first review, and the first session gives way.
  const leadsReview = due !== null && Boolean(first.review) && !first.evening
  useEffect(() => {
    if (leadsReview) {
      move({ today: null })
    }
  }, [leadsReview, move])
  const setMoment = useCallback(
    (today: FirstWeek['today']) => move({ today }),
    [move],
  )
  const endWalk = useCallback(() => move({ today: null }), [move])
  const [guideSlot, setGuideSlot] = useState<HTMLElement | null>(null)
  const now = useNow(today.dataUpdatedAt)
  const minute = today.data
    ? localMinute(today.data, today.dataUpdatedAt, now)
    : 0
  const film = useMorning({
    view: today.data,
    minute,
    owner,
    first,
    busy: Boolean(first.today || first.evening) || leadsReview || isDue,
    move,
  })
  const [opened, setOpened] = useState<Opened>(null)
  const [length, setLength] = useState<Length>('60')
  const close = () => setOpened(null)

  if (today.error && !today.data) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5 sm:p-6"
      >
        <p className="text-sm">{errorMessage(today.error)}</p>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => void today.refetch()}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  if (!today.data) {
    return <TodaySkeleton />
  }

  const view = today.data
  const areaList = areas.data ?? []
  const prayerMinute = (name: 'maghrib' | 'isha') =>
    view.prayers.find((p) => p.name === name)?.minute ?? Infinity
  const openTasks = (tasks.data ?? []).filter(
    (task) => !task.done && view.sessions.some((s) => s.taskId === task.id),
  ).length
  const panel = (block: TodayBlock) => (
    <PeriodPanel
      block={block}
      minute={minute}
      areas={offeredAreas(view, areaList)}
      sessions={view.sessions.filter((s) => s.block === block.name)}
      timer={view.timer}
      length={length}
      onClose={close}
      onSession={(id) => setOpened({ kind: 'session', id })}
      onLog={() =>
        setOpened({
          kind: 'log',
          block: {
            start: block.start,
            end: block.end,
            areaId:
              partAt(divisionOf(block, minute), minute)?.areaId ?? block.areaId,
          },
        })
      }
    />
  )
  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">{t('today.title')}</h1>
      {due ? (
        <WrapUpCard
          due={due}
          guide={
            leadsReview && guideSlot && !film
              ? { isFirst: (first.review ?? '') >= weekStart, slot: guideSlot }
              : null
          }
        />
      ) : null}
      {done ? (
        <WeekDoneCard
          minutes={done.minutes}
          late={done.late}
          onShare={() => setOpened({ kind: 'week', weekStart: done.weekStart })}
        />
      ) : null}
      {isDue ? <FirstWeekCard step={first.step ?? 1} /> : null}
      <div className={GRID}>
        <div className={TOP}>
          <TimerCard
            view={view}
            minute={minute}
            receivedAt={today.dataUpdatedAt}
            areas={areaList}
            tasks={tasks}
            finishQuestion={finishQuestion}
            length={length}
            onLength={setLength}
          />
          {evening(
            {
              date: view.date,
              afterMaghrib: minute >= prayerMinute('maghrib'),
              afterIsha: minute >= prayerMinute('isha'),
              sessions: view.sessions,
              habits: view.habits,
              areas: areaList,
              openTasks,
            },
            {
              from: first.evening,
              // The first morning comes before any guide.
              slot: film ? null : guideSlot,
              update: move,
            },
          )}
        </div>
        <div className={`${DAY} *:flex-1`}>
          <DayColumn
            view={view}
            plannedNext={plannedNext}
            minute={minute}
            areas={areaList}
            opened={opened?.kind === 'block' ? opened.name : null}
            onOpen={(name) => setOpened(name && { kind: 'block', name })}
            panel={panel}
            onLogEarlier={() => setOpened({ kind: 'log' })}
          />
        </div>
        <div className={REST}>
          {notes(areaList, view.timer?.areaId ?? null)}
          {habits(view.habits)}
        </div>
      </div>
      {film || !first.today ? null : first.today === 'walk' ? (
        <DayWalk onEnd={endWalk} />
      ) : isMorning(first.today) ? (
        <MorningGuide
          key={first.today}
          moment={first.today}
          view={view}
          minute={minute}
          areas={areaList}
          weekBegins={first.evening === view.date}
          opened={opened?.kind === 'block' ? opened.name : null}
          onMoment={setMoment}
        />
      ) : (
        <FirstSessionGuide
          moment={first.today}
          running={view.timer !== null}
          late={done?.late ?? false}
          onMoment={setMoment}
        />
      )}
      {film && !areas.isPending
        ? morning(
            {
              date: view.date,
              name,
              minute,
              prayers: view.prayers,
              plan: dayPlan(view),
              areas: areaList,
              kind: film.isBack
                ? 'back'
                : first.evening === view.date
                  ? 'week'
                  : 'day',
              daysLeft: weekLength({ start: view.date, end: weekEnd }),
            },
            (isEmpty) =>
              move({
                seen: view.date,
                morning: null,
                today: leadsReview
                  ? null
                  : !film.isFirst
                    ? 'back'
                    : isEmpty
                      ? 'small'
                      : 'morning',
              }),
          )
        : null}
      <div ref={setGuideSlot} className="contents" />
      {opened?.kind === 'log' ? logWork(opened.block, close) : null}
      {opened?.kind === 'session' ? session(opened.id, close) : null}
      {opened?.kind === 'week' ? weekShare(opened.weekStart, close) : null}
    </div>
  )
}
