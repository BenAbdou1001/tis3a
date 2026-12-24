import type { Block } from '@tis3a/contracts'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useNow } from '@/shared/hooks/use-now'
import { errorMessage, t } from '@/shared/i18n/t'
import { useToday, useTodayAreas, useTodayTasks } from '../api/queries'
import { offeredAreas } from '../lib/areas'
import type { Length } from '../lib/length'
import { localMinute } from '../lib/now'
import { divisionOf, partAt } from '../lib/parts'
import type {
  TodayArea,
  TodayBlock,
  TodayEvening,
  TodayHabit,
  TodayLogBlock,
} from '../types'
import { DayColumn } from './DayColumn'
import { PeriodPanel } from './PeriodPanel'
import { TimerCard } from './TimerCard'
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
  /** The evening review, from Maghrib on (close feature). */
  evening: (day: TodayEvening) => ReactNode
}

type Opened =
  // The name only: the block itself is read from the query, so a change shows at once.
  | { kind: 'block'; name: Block }
  | { kind: 'log'; block?: TodayLogBlock }
  | { kind: 'session'; id: string }
  | null

// Phones: timer, day, then the rest. From `lg` the day stands beside them, over both rows.
// On desktop the cards reach the bottom of the window (7.5rem: top bar and margins), up to a comfortable height.
const GRID =
  'grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:min-h-[min(calc(100dvh-7.5rem),60rem)] lg:grid-rows-[1fr_auto]'
const TOP = 'flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1'
const DAY = 'flex min-w-0 flex-col lg:col-start-1 lg:row-span-2 lg:row-start-1'
const REST =
  'grid min-w-0 grid-cols-1 gap-6 lg:col-start-2 lg:row-start-2 md:grid-cols-2'

/** Today, the work desk: the timer with the areas, the day around the prayers, notes and habits. */
export function TodayPage({
  logWork,
  session,
  finishQuestion,
  notes,
  habits,
  evening,
}: TodayPageProps) {
  const today = useToday()
  const areas = useTodayAreas()
  const tasks = useTodayTasks()
  const now = useNow()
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
    return (
      <output
        aria-busy="true"
        aria-label={t('common.pending')}
        className={GRID}
      >
        <Skeleton className={`${TOP} h-60 rounded-2xl`} />
        <Skeleton className={`${DAY} h-96 rounded-2xl`} />
        <Skeleton className={`${REST} h-72 rounded-2xl`} />
      </output>
    )
  }

  const view = today.data
  const minute = localMinute(view, today.dataUpdatedAt, now)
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
      <WrapUpCard date={view.date} />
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
          {minute >= prayerMinute('maghrib')
            ? evening({
                date: view.date,
                afterIsha: minute >= prayerMinute('isha'),
                sessions: view.sessions,
                prayers: view.prayers.map((p) => p.minute),
                habits: view.habits,
                areas: areaList,
                openTasks,
                now: view.serverNow + Math.max(0, now - today.dataUpdatedAt),
              })
            : null}
        </div>
        <div className={`${DAY} *:flex-1`}>
          <DayColumn
            view={view}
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
      {opened?.kind === 'log' ? logWork(opened.block, close) : null}
      {opened?.kind === 'session' ? session(opened.id, close) : null}
    </div>
  )
}
