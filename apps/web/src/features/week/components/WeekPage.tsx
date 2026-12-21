import type { ReactNode } from 'react'
import { useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { useSetTaskDone } from '../api/mutations'
import { useWeekNeighbours, useWeekStart, useWeekView } from '../api/queries'
import type {
  WeekPlan,
  WeekRebalanceInput,
  WeekSession,
  WeekTask,
  WeekView,
} from '../types'
import { FocusCard } from './FocusCard'
import { HabitsCard } from './HabitsCard'
import { TimeLog } from './TimeLog'
import { WeekHeader } from './WeekHeader'
import { WeekSummary } from './WeekSummary'
import { WeeklyPlan } from './WeeklyPlan'
import { WrapUpRow } from './WrapUpRow'

interface WeekPageProps {
  /** `?week=`; absent = this week. */
  week?: string
  /** The rebalance sheet (plans feature). */
  rebalance: (input: WeekRebalanceInput, onClose: () => void) => ReactNode
  /** The area editor (areas feature). */
  editArea: (areaId: string, onClose: () => void) => ReactNode
  /** The task editor on a task (tasks feature). */
  editTask: (task: WeekTask, onClose: () => void) => ReactNode
  /** The task editor creating a task in an area (tasks feature). */
  addTask: (areaId: string, onClose: () => void) => ReactNode
  /** Log work preset to a day of this week (sessions feature). */
  logWork: (date: string, onClose: () => void) => ReactNode
  /** The session dialog (sessions feature). */
  session: (session: WeekSession, onClose: () => void) => ReactNode
}

type Opened =
  | { kind: 'log'; date: string }
  | { kind: 'session'; id: string }
  | { kind: 'rebalance' }
  | { kind: 'area'; id: string }
  | { kind: 'task'; id: string }
  | { kind: 'add'; areaId: string }
  | null

const toRebalanceInput = (
  view: WeekView,
  plan: WeekPlan,
): WeekRebalanceInput => ({
  weekStart: view.weekStart,
  lastDay: view.days.at(-1)?.date ?? view.weekStart,
  sessionsCount: view.sessionsCount,
  minutesLeft: Math.max(0, view.targetMinutes - view.loggedMinutes),
  targetMinutes: view.targetMinutes,
  areas: view.areas
    .filter((area) => plan.areaIds.includes(area.id))
    .map(({ id, name, swatch, points }) => ({ id, name, swatch, points })),
})

/** Week: header, summary, the weekly plan | habits and "When you focus", then the wrap-up entry last. */
export function WeekPage({
  week,
  rebalance,
  editArea,
  editTask,
  addTask,
  logWork,
  session,
}: WeekPageProps) {
  const weekStart = useWeekStart(week)
  const view = useWeekView(weekStart)
  const neighbours = useWeekNeighbours(weekStart)
  const setDone = useSetTaskDone(weekStart ?? '')
  const [opened, setOpened] = useState<Opened>(null)
  const close = () => setOpened(null)

  if (view.error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5 sm:p-6"
      >
        <p className="text-sm">{errorMessage(view.error)}</p>
        <Button variant="outline" className="min-h-11" onClick={view.retry}>
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  if (!view.data) {
    return (
      <output
        aria-busy="true"
        aria-label={t('common.pending')}
        className="flex flex-col gap-6"
      >
        <Skeleton className="h-20 w-72" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </output>
    )
  }

  const data = view.data
  // Gone (deleted elsewhere) closes the editor: nothing renders.
  const openedTask =
    opened?.kind === 'task'
      ? data.areas
          .flatMap((area) => area.tasks)
          .find((task) => task.id === opened.id)
      : undefined
  // Read from the fresh week: a deleted session closes its dialog.
  const openedSession =
    opened?.kind === 'session'
      ? data.days
          .flatMap((day) => day.sessions)
          .find((entry) => entry.id === opened.id)
      : undefined
  // Only this week can be rebalanced.
  const activePlan = data.isCurrent ? data.plan : null
  return (
    <div className="flex flex-col gap-6">
      <WeekHeader
        weekStart={data.weekStart}
        weekEnd={data.days.at(-1)?.date ?? data.weekStart}
        isCurrent={data.isCurrent}
        previous={neighbours?.previous ?? data.weekStart}
        // Next week is the last one the API serves, unless this is the short week before it.
        next={
          data.isCurrent || data.isPast || neighbours?.isShort
            ? (neighbours?.next ?? null)
            : null
        }
      />
      <WeekSummary view={data} />
      {/* Wide: the plan | the side column (340 px). Phones, in DOM order: plan, habits, when you focus. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <WeeklyPlan
            plan={data.plan}
            canPlan={data.isCurrent}
            areas={data.areas}
            onRebalance={
              activePlan ? () => setOpened({ kind: 'rebalance' }) : undefined
            }
            onEditArea={(area) => setOpened({ kind: 'area', id: area.id })}
            onAddTask={(area) => setOpened({ kind: 'add', areaId: area.id })}
            onEditTask={(task) => setOpened({ kind: 'task', id: task.id })}
            onToggleTask={(task, done) => setDone.mutate({ id: task.id, done })}
          />
        </div>
        <div className="flex flex-col gap-6">
          {/* Habit days exist for this week only. */}
          {data.isCurrent ? <HabitsCard /> : null}
          <FocusCard sessions={data.sessions} />
        </div>
      </div>
      <TimeLog
        view={data}
        // Log work only reaches days of this week.
        onLog={
          data.isCurrent
            ? (date) => setOpened({ kind: 'log', date })
            : undefined
        }
        onOpenSession={(id) => setOpened({ kind: 'session', id })}
      />
      <WrapUpRow view={data} />
      {opened?.kind === 'rebalance' && activePlan
        ? rebalance(toRebalanceInput(data, activePlan), close)
        : null}
      {opened?.kind === 'area' ? editArea(opened.id, close) : null}
      {openedTask ? editTask(openedTask, close) : null}
      {opened?.kind === 'add' ? addTask(opened.areaId, close) : null}
      {opened?.kind === 'log' ? logWork(opened.date, close) : null}
      {openedSession ? session(openedSession, close) : null}
    </div>
  )
}
