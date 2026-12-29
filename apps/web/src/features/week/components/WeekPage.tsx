import type { ReactNode } from 'react'
import { useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Tabs, TabsContent } from '@/shared/components/ui/tabs'
import { useReplay } from '@/shared/hooks/use-replay'
import { errorMessage, t } from '@/shared/i18n/t'
import { SWATCH_PAGE } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useWeekGuide } from '../hooks/use-week-guide'
import { behindArea } from '../lib/behind'
import { firstStage } from '../lib/guide'
import type { WeekGuideStage } from '../lib/guide'
import { useSetTaskDone } from '../api/mutations'
import {
  useIsLastWeekOpen,
  useWeekClock,
  useWeekNeighbours,
  useShownWeek,
  useWeekView,
} from '../api/queries'
import type {
  WeekNotesInput,
  WeekPeriodInput,
  WeekRebalanceActions,
  WeekRebalanceInput,
  WeekSession,
  WeekStartInput,
  WeekTask,
  WeekView,
} from '../types'
import { WeekCalendar } from './WeekCalendar'
import { WeekGuide } from './WeekGuide'
import { WeekHeader } from './WeekHeader'
import { WeekOverview } from './WeekOverview'
import { WeekSkeleton } from './WeekSkeleton'
import { ALL, WeekTabs } from './WeekTabs'
import { WeekTasks } from './WeekTasks'
import { WrapUpStrip } from './WrapUpStrip'

interface WeekPageProps {
  /** `?week=`; absent = this week, or the next while only that one is planned. */
  week?: string
  /** It opens on the rebalance. */
  opensRebalance?: boolean
  /** The rebalance, in the place of the page (plans feature). */
  rebalance: (
    input: WeekRebalanceInput,
    actions: WeekRebalanceActions,
  ) => ReactNode
  /** The area editor (areas feature); without an id it creates one. */
  editArea: (
    areaId: string | undefined,
    actions: { onClose: () => void; onSaved?: () => void },
  ) => ReactNode
  /** The task editor on a task (tasks feature). */
  editTask: (task: WeekTask, onClose: () => void) => ReactNode
  /** The task editor creating a goal task (tasks feature). */
  addGoalTask: (onClose: () => void) => ReactNode
  /** Log work preset to a day of this week (sessions feature). */
  logWork: (date: string, onClose: () => void) => ReactNode
  /** The session dialog (sessions feature). */
  session: (session: WeekSession, onClose: () => void) => ReactNode
  /** The start button (today feature). */
  start: (input: WeekStartInput) => ReactNode
  /** The notes of the area in view, or of none (notes feature). */
  notes: (input: WeekNotesInput) => ReactNode
  /** A period of a day (today feature). */
  period: (input: WeekPeriodInput) => ReactNode
  /** The habits of this week (habits feature). */
  habits: (today: string) => ReactNode
}

type Opened =
  | { kind: 'log'; date: string }
  | { kind: 'session'; id: string }
  | { kind: 'area'; id: string | undefined }
  | { kind: 'task'; id: string }
  | { kind: 'goalTask' }
  | null

const toRebalanceInput = (view: WeekView): WeekRebalanceInput => ({
  weekStart: view.weekStart,
  lastDay: view.days.at(-1)?.date ?? view.weekStart,
  targetMinutes: view.targetMinutes,
  areas: [
    ...view.areas.filter(({ points }) => points > 0),
    ...view.allAreas
      .filter(({ id }) => !view.areas.some((a) => a.id === id && a.points > 0))
      .map((area) => ({
        points: 0,
        loggedMinutes: 0,
        ...view.areas.find(({ id }) => id === area.id),
        ...area,
      })),
  ].map(({ id, name, swatch, points, loggedMinutes }) => ({
    id,
    name,
    swatch,
    points,
    loggedMinutes,
    inPlan: points > 0,
  })),
})

/** Week: the nine points with a page for the whole week and one for each area, the calendar, and the habits. */
export function WeekPage({
  week,
  opensRebalance = false,
  rebalance,
  editArea,
  editTask,
  addGoalTask,
  logWork,
  session,
  start,
  notes,
  period,
  habits,
}: WeekPageProps) {
  const { weekStart, current, plannedNext } = useShownWeek(week)
  const view = useWeekView(weekStart)
  const neighbours = useWeekNeighbours(weekStart)
  const clock = useWeekClock()
  const isLastWeekOpen = useIsLastWeekOpen(
    view.data?.isCurrent ? weekStart : undefined,
  )
  const setDone = useSetTaskDone(weekStart ?? '')
  const [picked, setPicked] = useState(ALL)
  const [rebalancing, setRebalancing] = useState(opensRebalance)
  const [opened, setOpened] = useState<Opened>(null)
  // Back from the rebalance: its buttons are gone, so the page takes the focus.
  const [isBack, setIsBack] = useState(false)
  // The whole week is first (-1), then the areas in their order: a later tab comes from the end.
  const page = useReplay<HTMLDivElement>(
    `${picked}:${rebalancing}`,
    view.data?.areas.findIndex(({ id }) => id === picked) ?? -1,
  )
  const guide = useWeekGuide()
  const [guideSlot, setGuideSlot] = useState<HTMLElement | null>(null)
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
  if (!view.data || !clock) {
    return <WeekSkeleton />
  }

  const data = view.data
  const weekEnd = data.days.at(-1)?.date ?? data.weekStart
  // An area without points shows once it holds something; the rebalance offers the others.
  const areas = data.areas.filter(
    ({ points, loggedMinutes, tasks }) =>
      points > 0 || loggedMinutes > 0 || tasks.some(({ done }) => done),
  )
  const area = areas.find(({ id }) => id === picked)
  const active = area?.id ?? ALL
  // Only this week can be rebalanced, and only until it is wrapped up.
  const canRebalance = data.isCurrent && data.plan?.status === 'active'
  const isRebalancing = rebalancing && canRebalance
  const isWrapUpDue =
    isLastWeekOpen || (canRebalance && clock.today === weekEnd)
  const behind =
    canRebalance && !isWrapUpDue && guide.offered !== data.weekStart
      ? behindArea(data, clock)
      : null
  const stage =
    guide.stage ??
    firstStage(guide.waits, data, isWrapUpDue) ??
    (behind && 'behind')
  const moveGuide = (next: WeekGuideStage) => {
    if (next === 'balance' || next === 'ahead') {
      setPicked(ALL)
    }
    if (next === 'home') {
      guide.finish(data)
    } else {
      guide.setStage(next)
    }
  }
  // Practised once: after it, the rebalance is the user's own.
  const practises =
    stage !== null && stage !== 'end' && stage !== 'behind' && stage !== 'home'
  const openRebalance = () => {
    setPicked(ALL)
    setRebalancing(true)
  }
  // Gone (deleted elsewhere) closes the editor: nothing renders.
  const openedTask =
    opened?.kind === 'task'
      ? [
          ...data.areas.flatMap(({ tasks }) => tasks),
          ...(data.plan?.goalTasks ?? []),
        ].find(({ id }) => id === opened.id)
      : undefined
  // Read from the fresh week: a deleted session closes its dialog.
  const openedSession =
    opened?.kind === 'session'
      ? data.days
          .flatMap(({ sessions }) => sessions)
          .find(({ id }) => id === opened.id)
      : undefined

  return (
    <div className="flex flex-col gap-6 pb-10">
      <WeekHeader
        weekStart={data.weekStart}
        weekEnd={weekEnd}
        isCurrent={data.isCurrent}
        isPast={data.isPast}
        current={current ?? data.weekStart}
        previous={neighbours?.previous ?? data.weekStart}
        // Next week is the last one the API serves.
        next={data.isCurrent || data.isPast ? (neighbours?.next ?? null) : null}
      />
      {isWrapUpDue && !isRebalancing ? (
        <WrapUpStrip view={data} isOverdue={isLastWeekOpen} />
      ) : null}
      <Tabs value={active} onValueChange={setPicked} className="gap-0">
        <WeekTabs
          view={data}
          areas={areas}
          active={active}
          disabled={isRebalancing}
          onNewArea={
            data.isCurrent
              ? () => setOpened({ kind: 'area', id: undefined })
              : undefined
          }
        />
        <TabsContent
          ref={page}
          value={active}
          className={cn(
            'rounded-[24px] px-5 py-7 transition-colors duration-(--motion-move) focus-visible:outline-2 focus-visible:outline-ring lg:rounded-[28px] lg:p-10',
            area ? SWATCH_PAGE[area.swatch] : 'bg-card',
            // The first tab and its page share their corner.
            active === ALL &&
              (isRebalancing
                ? 'lg:rounded-ss-none'
                : 'rounded-ss-none lg:rounded-ss-none'),
          )}
        >
          {isRebalancing ? (
            rebalance(toRebalanceInput(data), {
              onClose: () => {
                setRebalancing(false)
                setIsBack(true)
                if (practises) {
                  moveGuide('end')
                } else if (stage === 'behind') {
                  moveGuide('home')
                }
              },
              onNewArea: () => setOpened({ kind: 'area', id: undefined }),
              guide: practises
                ? {
                    slot: guideSlot,
                    onLater: () => {
                      setRebalancing(false)
                      setIsBack(true)
                      moveGuide('home')
                    },
                  }
                : undefined,
            })
          ) : (
            <div className="flex flex-col gap-12">
              <WeekOverview
                view={data}
                clock={clock}
                area={area}
                takesFocus={isBack}
                arrives={stage === 'points'}
                isWrapUpDue={isWrapUpDue}
                plannedNext={plannedNext}
                start={
                  data.isCurrent && data.plan && data.allAreas.length > 0
                    ? start({
                        areas: data.allAreas,
                        areaId: area?.id ?? null,
                        quiet: isWrapUpDue,
                        className: 'max-sm:flex-1',
                      })
                    : null
                }
                onRebalance={canRebalance ? openRebalance : undefined}
                onEditArea={
                  area
                    ? () => setOpened({ kind: 'area', id: area.id })
                    : undefined
                }
              >
                <WeekTasks
                  // A list left open does not follow to another tab.
                  key={active}
                  view={data}
                  area={area}
                  onToggle={(task, done) =>
                    setDone.mutate({ id: task.id, done })
                  }
                  onEdit={(task) => setOpened({ kind: 'task', id: task.id })}
                  onAddGoalTask={() => setOpened({ kind: 'goalTask' })}
                />
              </WeekOverview>
              {/* Notes have no week of their own: they show on the one lived in. */}
              {data.isCurrent
                ? notes({ areas: data.allAreas, areaId: area?.id ?? null })
                : null}
            </div>
          )}
        </TabsContent>
      </Tabs>
      <div
        inert={isRebalancing}
        className={cn(
          'flex flex-col gap-6',
          isRebalancing && 'opacity-40 max-lg:hidden',
        )}
      >
        <WeekCalendar
          view={data}
          clock={clock}
          activeAreaId={area?.id ?? null}
          period={period}
          onSession={(id) => setOpened({ kind: 'session', id })}
          onLog={(date) => setOpened({ kind: 'log', date })}
        />
        {/* Habit days exist for this week only. */}
        {data.isCurrent ? habits(clock.today) : null}
      </div>
      {stage && !isRebalancing ? (
        <WeekGuide
          view={data}
          area={area}
          behind={behind}
          stage={stage}
          onStage={moveGuide}
          onHome={guide.onHome}
        />
      ) : null}
      <div ref={setGuideSlot} className="contents" />
      {opened?.kind === 'area'
        ? editArea(opened.id, {
            onClose: close,
            // A new area waits in the rebalance for its first point.
            onSaved:
              opened.id === undefined && canRebalance
                ? openRebalance
                : undefined,
          })
        : null}
      {openedTask ? editTask(openedTask, close) : null}
      {opened?.kind === 'goalTask' ? addGoalTask(close) : null}
      {opened?.kind === 'log' ? logWork(opened.date, close) : null}
      {openedSession ? session(openedSession, close) : null}
    </div>
  )
}
