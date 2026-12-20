import type { Block } from '@tis3a/contracts'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import {
  useGoalTaskIds,
  useToday,
  useTodayAreas,
  useTodayTasks,
} from '../api/queries'
import { useNow } from '@/shared/hooks/use-now'
import { localMinute } from '../lib/now'
import type {
  TodayEvening,
  TodayHabit,
  TodayLogBlock,
  TodayTask,
} from '../types'
import { BlockDialog } from './BlockDialog'
import { DayAgenda } from './DayAgenda'
import { FocusPanel } from './FocusPanel'
import { TodayHeader } from './TodayHeader'
import { WeekCard } from './WeekCard'
import { WrapUpCard } from './WrapUpCard'

interface TodayPageProps {
  /** The user's display name, for the greeting. */
  name?: string
  /** The log work dialog (sessions feature); `block` when opened from a block of today. */
  logWork: (block: TodayLogBlock | undefined, onClose: () => void) => ReactNode
  /** The dialog of one of today's sessions (sessions feature). */
  session: (id: string, onClose: () => void) => ReactNode
  /** A block's Focus/Rest choice (settings feature). */
  blockType: (block: Block) => ReactNode
  /** The task editor on a task (tasks feature). */
  editTask: (task: TodayTask, onClose: () => void) => ReactNode
  /** The finish question after a stop (sessions feature). */
  finishQuestion: ReactNode
  /** The habits card of the side column (habits feature). */
  habits: (habits: TodayHabit[]) => ReactNode
  /** A habit's check in the agenda (habits feature). */
  habitCheck: (habit: TodayHabit) => ReactNode
  /** "تمّت" on the focus panel during a habit's time (habits feature). */
  habitDone: (habit: TodayHabit) => ReactNode
  /** The evening review of the side column, from Maghrib on (close feature). */
  evening: (day: TodayEvening) => ReactNode
}

type Opened =
  // The name only: the block itself is read from the query, so a Focus/Rest change shows at once.
  | { kind: 'block'; name: Block }
  | { kind: 'log'; block?: TodayLogBlock }
  | { kind: 'session'; id: string }
  | null

/** Today: the header, the focus panel, the day around the prayers and this week. "Now" moves on each minute. */
export function TodayPage({
  name,
  logWork,
  session,
  blockType,
  editTask,
  finishQuestion,
  habits,
  habitCheck,
  habitDone,
  evening,
}: TodayPageProps) {
  const today = useToday()
  const areas = useTodayAreas()
  const goalTasks = useGoalTaskIds()
  const tasks = useTodayTasks()
  const now = useNow()
  const [opened, setOpened] = useState<Opened>(null)
  const close = () => setOpened(null)

  if (today.error) {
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
        className="flex flex-col gap-6"
      >
        <Skeleton className="h-16 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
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
  const openedBlock =
    opened?.kind === 'block'
      ? view.blocks.find((b) => b.name === opened.name)
      : undefined
  return (
    <div className="flex flex-col gap-6">
      <TodayHeader view={view} minute={minute} name={name} />
      <WrapUpCard date={view.date} />
      {/* Wide: focus and agenda | the side column (340 px). Phones: focus, (review), (habits), agenda, this week. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <div className="order-1 min-w-0 lg:order-none">
            <FocusPanel
              view={view}
              minute={minute}
              receivedAt={today.dataUpdatedAt}
              areas={areaList}
              tasks={tasks}
              editTask={editTask}
              finishQuestion={finishQuestion}
              habitDone={habitDone}
            />
          </div>
          <div className="order-4 min-w-0 lg:order-none">
            <DayAgenda
              view={view}
              minute={minute}
              areas={areaList}
              onBlock={(block) =>
                setOpened({ kind: 'block', name: block.name })
              }
              onSession={(id) => setOpened({ kind: 'session', id })}
              onLogEarlier={() => setOpened({ kind: 'log' })}
              habitCheck={habitCheck}
            />
          </div>
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-6">
          {minute >= prayerMinute('maghrib') ? (
            <div className="order-2 lg:order-none">
              {evening({
                date: view.date,
                afterIsha: minute >= prayerMinute('isha'),
                sessions: view.sessions,
                prayers: view.prayers.map((p) => p.minute),
                habits: view.habits,
                areas: areaList,
                openTasks,
                now: view.serverNow + Math.max(0, now - today.dataUpdatedAt),
              })}
            </div>
          ) : null}
          <div className="order-3 lg:order-none">{habits(view.habits)}</div>
          {view.plan ? (
            <div className="order-5 lg:order-none">
              <WeekCard
                plan={view.plan}
                areas={areaList}
                sessions={view.sessions}
                goalTaskIds={goalTasks.data ?? []}
              />
            </div>
          ) : null}
        </div>
      </div>
      {openedBlock ? (
        <BlockDialog
          block={openedBlock}
          minute={minute}
          areas={areaList}
          blockType={blockType(openedBlock.name)}
          onClose={close}
          onLog={() =>
            setOpened({
              kind: 'log',
              block: {
                start: openedBlock.start,
                end: openedBlock.end,
                areaId: openedBlock.areaId,
              },
            })
          }
        />
      ) : null}
      {opened?.kind === 'log' ? logWork(opened.block, close) : null}
      {opened?.kind === 'session' ? session(opened.id, close) : null}
    </div>
  )
}
