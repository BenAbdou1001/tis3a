import { Link } from '@tanstack/react-router'
import type { TimerTargetMinutes } from '@tis3a/contracts'
import { Clock, Pause, Pencil, Play, Repeat, Square } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState, useSyncExternalStore } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Segmented } from '@/shared/components/common/Segmented'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import { hasSessionFlag, setSessionFlag } from '@/shared/lib/session-flags'
import { cn } from '@/shared/lib/utils'
import { useFinishPromptStore } from '@/shared/stores/finish-prompt-store'
import {
  usePauseTimer,
  useResumeTimer,
  useStartTimer,
  useStopTimer,
} from '../api/mutations'
import { useNow } from '@/shared/hooks/use-now'
import { habitNow, nextPrayer, whereIsNow } from '../lib/now'
import { countdownEnd, elapsedSeconds, readout } from '@/shared/lib/timer'
import type {
  TodayArea,
  TodayHabit,
  TodayTask,
  TodayTimer,
  TodayView,
} from '../types'
import { ChangeFocusDialog } from './ChangeFocusDialog'
import type { FocusChoice } from './ChangeFocusDialog'

type FocusState =
  | 'ready'
  | 'running'
  | 'paused'
  | 'saved'
  | 'pick'
  | 'rest'
  | 'prayer'
  | 'habit'
  | 'no-plan'

const DURATIONS = ['open', '30', '60', '90', '120'] as const
type Duration = (typeof DURATIONS)[number]

/** A prayer warning shows this many minutes before the adhan (domain rule). */
const PRAYER_SOON = 15

const TAG_TONE: Record<Exclude<FocusState, 'no-plan'>, string> = {
  ready: 'bg-muted text-muted-foreground',
  pick: 'bg-muted text-muted-foreground',
  rest: 'bg-muted text-muted-foreground',
  // The foreground on the tint: success/warning text on it misses 4.5:1 at 12 px in light.
  running: 'bg-success/10 text-foreground',
  saved: 'bg-success/10 text-foreground',
  paused: 'bg-warning/10 text-foreground',
  prayer: 'bg-primary/10 text-primary',
  habit: 'bg-primary/10 text-primary',
}

// "Focus instead" sets a habit aside for the rest of its window today; a reload keeps it.
const focusInsteadKey = (date: string, habit: TodayHabit) =>
  `tis3a.habitFocusInstead.${date}.${habit.id}`
// Storage has no change event here: "Focus instead" re-renders the panel itself.
const noSubscribe = () => () => undefined

interface FocusPanelProps {
  view: TodayView
  minute: number
  /** When Today was received (ms): the timer and "now" move on from it with the device clock. */
  receivedAt: number
  areas: TodayArea[]
  /** The tasks list query: a timer or a change names its task by id only. */
  tasks: { data?: TodayTask[]; error: unknown; refetch: () => unknown }
  /** The task editor (tasks feature). */
  editTask: (task: TodayTask, onClose: () => void) => ReactNode
  /** "Finished «task»?" after a stop (sessions feature), inline in the saved line. */
  finishQuestion: ReactNode
  /** "تمّت" on the habit whose time it is (habits feature). */
  habitDone: (habit: TodayHabit) => ReactNode
}

/**
 * The primary card of Today: what to work on now and the timer. Recommends from the plan, starts, pauses, resumes and
 * stops; a change covers the next session only. Never stops anything for a prayer, only says so.
 */
export function FocusPanel({
  view,
  minute,
  receivedAt,
  areas,
  tasks,
  editTask,
  finishQuestion,
  habitDone,
}: FocusPanelProps) {
  const [length, setLength] = useState<Duration>('open')
  // "This session only" (Change) or a pick in own mode; dropped once a session starts.
  const [choice, setChoice] = useState<
    (FocusChoice & { oneOff: boolean }) | null
  >(null)
  // The stop's confirmation; `asked` while the finish question (sessions feature, in the slot) is about its task.
  const [saved, setSaved] = useState<{
    minutes: number
    area: string
    asked: boolean
  } | null>(null)
  const finishPending = useFinishPromptStore((s) => s.pending !== null)
  const [opened, setOpened] = useState<'change' | 'edit' | null>(null)
  // Bumped by "Focus instead" so the panel reads the session flag again.
  const [, setSetAside] = useState(0)
  // The ids set aside today. The server render reads none (no storage), so hydration matches; the client reads them next.
  const setAside = useSyncExternalStore(
    noSubscribe,
    () =>
      view.habits
        .filter((h) => hasSessionFlag(focusInsteadKey(view.date, h)))
        .map((h) => h.id)
        .join(' '),
    () => '',
  )
  const start = useStartTimer()
  const pause = usePauseTimer()
  const resume = useResumeTimer()
  const stop = useStopTimer()

  const now = whereIsNow(view, minute)
  const timer = view.timer
  const recommendation = now.kind === 'block' ? view.recommendation : null
  const planned = recommendation?.mode === 'arrange' ? recommendation : null
  const pickable =
    !timer && !choice && recommendation?.mode === 'own'
      ? recommendation.areas
      : []
  const taskList = tasks.data ?? []
  const findTask = (id: string | null | undefined) =>
    id ? taskList.find((task) => task.id === id) : undefined
  // A task named by id while the list is loading or failed: never claim "no task".
  const taskUnknown =
    !tasks.data && Boolean(timer ? timer.taskId : choice?.taskId)
  const areaId = timer?.areaId ?? choice?.areaId ?? planned?.areaId ?? null
  const area = areas.find((a) => a.id === areaId)
  const task = timer
    ? findTask(timer.taskId)
    : choice
      ? findTask(choice.taskId)
      : (planned?.task ?? undefined)
  // As the prototype: the badge marks the pick before the start, not the running session.
  const oneOff = !timer && (choice?.oneOff ?? false)
  const nextArea =
    now.kind === 'prayer' && now.nextBlock?.type === 'focus'
      ? areas.find((a) => a.id === now.nextBlock?.areaId)
      : undefined

  // FR-05 (W4.1): a habit's time takes the panel unless a session runs or a pick was made.
  const habit =
    timer || choice
      ? null
      : habitNow(view, minute, (h) => setAside.split(' ').includes(h.id))

  // What the panel shows; the saved line sits on top of it until Next or the next start (prototype).
  const body: FocusState = timer
    ? timer.pausedAt === null
      ? 'running'
      : 'paused'
    : now.kind === 'prayer' && !choice
      ? 'prayer'
      : habit
        ? 'habit'
        : !view.plan
          ? 'no-plan'
          : pickable.length > 0
            ? 'pick'
            : areaId
              ? 'ready'
              : 'rest'

  // FR-08: the next adhan within 15 min; a session that would end after it.
  const next = nextPrayer(view, minute)
  const end = timer
    ? countdownEnd(timer, view.serverMinute, minute)
    : body === 'ready' && length !== 'open'
      ? minute + Number(length)
      : null
  const soon = next !== null && next.minutesLeft <= PRAYER_SOON
  const afterPrayer = next !== null && end !== null && end > next.prayer.minute

  const startTimer = () => {
    if (!areaId) {
      return
    }
    start.mutate(
      {
        areaId,
        taskId: task?.id,
        targetMinutes:
          length === 'open'
            ? undefined
            : (Number(length) as TimerTargetMinutes),
        oneOff: choice?.oneOff || undefined,
      },
      {
        onSuccess: () => {
          setChoice(null)
          setSaved(null)
        },
      },
    )
  }
  const stopTimer = () =>
    stop.mutate(undefined, {
      onSuccess: (result) =>
        setSaved(
          result.discarded
            ? null
            : {
                minutes: result.session.minutes,
                area: result.session.areaName ?? area?.name ?? '',
                asked: result.askFinishTask && Boolean(result.session.taskId),
              },
        ),
    })

  if (body === 'no-plan') {
    return (
      <Panel state={body}>
        <h2 className="text-xl font-medium">{t('today.focus.noPlan')}</h2>
        <p className="text-sm text-muted-foreground">
          {t('today.focus.noPlanDescription')}
        </p>
        <Button asChild className="min-h-11 self-start">
          <Link to="/plan">{t('today.focus.plan')}</Link>
        </Button>
      </Panel>
    )
  }

  // Answering the finish question closes the saved line with it (prototype).
  const showSaved = !timer && saved !== null && (!saved.asked || finishPending)
  // The question shows whoever stopped (this panel or the top bar).
  const asking = !timer && finishPending
  const state = showSaved || asking ? 'saved' : body
  return (
    <Panel state={state}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">
          {now.kind === 'block'
            ? t('today.focus.block', {
                block: t(`blocks.${now.block.name}`),
                time: hm(now.block.end),
              })
            : now.kind === 'prayer'
              ? `${t(`prayers.${now.prayer.name}`)} · ${hm(now.prayer.minute)}`
              : null}
        </span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-xs font-medium',
            TAG_TONE[state],
          )}
        >
          {t(`today.focus.tag.${state}`)}
        </span>
      </div>

      {showSaved ? (
        <output className="flex flex-wrap items-center gap-3 rounded-xl bg-success/10 px-4 py-3">
          <span className="min-w-0 flex-1 text-sm">
            {t('today.focus.saved', {
              length: duration(saved.minutes),
              area: saved.area,
            })}
          </span>
          {saved.asked ? null : (
            <Button
              variant="ghost"
              className="min-h-11"
              onClick={() => setSaved(null)}
            >
              {t('today.focus.next')}
            </Button>
          )}
        </output>
      ) : null}
      {asking ? finishQuestion : null}

      {body === 'habit' && habit ? (
        <div>
          <div className="mb-1.5 flex items-center gap-2.5">
            <Dot swatch={habit.swatch} />
            <h2 className="text-2xl font-medium leading-tight">
              {t('today.focus.habit', {
                habit: habit.name,
                time: hm(habit.end),
              })}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            {t('today.focus.habitHint')}
          </p>
        </div>
      ) : body === 'prayer' && now.kind === 'prayer' ? (
        <div>
          <h2 className="text-2xl font-medium">
            {t('today.focus.prayer', {
              prayer: t(`prayers.${now.prayer.name}`),
            })}
          </h2>
          {now.nextBlock ? (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {[
                t('today.focus.nextBlock', {
                  block: t(`blocks.${now.nextBlock.name}`),
                  time: hm(now.nextBlock.start),
                }),
                nextArea?.name ??
                  t(
                    now.nextBlock.type === 'focus'
                      ? 'today.agenda.focusTime'
                      : 'today.agenda.rest',
                  ),
              ].join(' · ')}
            </p>
          ) : null}
        </div>
      ) : (
        <div>
          {area ? (
            <div className="mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <Dot swatch={area.swatch} />
              <span className="font-medium">{area.name}</span>
              {task?.isGoal ? <Badge>{t('today.focus.goalTask')}</Badge> : null}
              {oneOff ? (
                <Badge variant="outline">{t('today.focus.oneOff')}</Badge>
              ) : null}
            </div>
          ) : null}
          {taskUnknown ? (
            tasks.error ? (
              <div role="alert" className="flex flex-wrap items-center gap-2">
                <p className="text-sm">{errorMessage(tasks.error)}</p>
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={() => void tasks.refetch()}
                >
                  {t('common.retry')}
                </Button>
              </div>
            ) : (
              <output aria-busy="true" aria-label={t('common.pending')}>
                <Skeleton className="h-8 w-48" />
              </output>
            )
          ) : (
            <h2
              className={cn(
                'font-medium leading-tight',
                timer ? 'text-lg' : 'text-2xl',
              )}
            >
              {body === 'pick'
                ? t('today.focus.pick')
                : (task?.title ??
                  (area
                    ? t('today.focus.noTask')
                    : now.kind === 'night'
                      ? t('today.focus.night')
                      : now.kind === 'block' && now.block.type === 'focus'
                        ? t('today.focus.nothingPlanned')
                        : t('today.focus.restTime')))}
            </h2>
          )}
          {task?.notes ? (
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">
              {task.notes}
            </p>
          ) : null}
          {body === 'ready' && planned && !choice && area ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {t('today.focus.reason', {
                area: area.name,
                points: planned.points,
              })}
            </p>
          ) : null}
          {body === 'rest' && now.kind === 'block' ? (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {t(
                now.block.type === 'focus'
                  ? 'today.focus.pickHint'
                  : 'today.focus.restHint',
              )}
            </p>
          ) : null}
        </div>
      )}

      {timer ? (
        <RunningTimer timer={timer} receivedAt={receivedAt} end={end} />
      ) : null}

      {(soon || afterPrayer) && next && body !== 'prayer' ? (
        <p className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-sm">
          <Clock
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-warning"
          />
          <span>
            {[
              soon
                ? t('today.focus.soon', {
                    prayer: t(`prayers.${next.prayer.name}`),
                    minutes: next.minutesLeft,
                  })
                : null,
              afterPrayer && end !== null
                ? t('today.focus.pastPrayer', {
                    time: hm(end % 1440),
                    prayer: t(`prayers.${next.prayer.name}`),
                    prayerTime: hm(next.prayer.minute),
                  })
                : null,
            ]
              .filter(Boolean)
              .join('. ')}
          </span>
        </p>
      ) : null}

      {body === 'habit' && habit ? (
        <div className="flex flex-wrap items-center gap-2">
          {habitDone(habit)}
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setSessionFlag(focusInsteadKey(view.date, habit))
              setSetAside((count) => count + 1)
            }}
          >
            <Repeat aria-hidden="true" />
            {t('today.focus.focusInstead')}
          </Button>
        </div>
      ) : body === 'prayer' ? (
        <Button
          variant="ghost"
          className="min-h-11 self-start"
          onClick={() => setOpened('change')}
        >
          <Repeat aria-hidden="true" />
          {t('today.focus.startNow')}
        </Button>
      ) : timer ? (
        <div className="flex flex-wrap items-center gap-2">
          {body === 'paused' ? (
            <Button
              className="min-h-11"
              disabled={resume.isPending}
              onClick={() => resume.mutate()}
            >
              <Play aria-hidden="true" />
              {t('today.focus.resume')}
            </Button>
          ) : (
            <Button
              variant="outline"
              className="min-h-11"
              disabled={pause.isPending}
              onClick={() => pause.mutate()}
            >
              <Pause aria-hidden="true" />
              {t('today.focus.pause')}
            </Button>
          )}
          <Button
            variant="outline"
            className="min-h-11"
            disabled={stop.isPending}
            onClick={stopTimer}
          >
            <Square aria-hidden="true" className="text-destructive" />
            {t('today.focus.stop')}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {body === 'pick' ? (
            <fieldset
              aria-label={t('today.focus.pick')}
              className="flex min-w-0 flex-wrap gap-2"
            >
              {pickable.map((option) => {
                const pick = areas.find((a) => a.id === option.areaId)
                return pick ? (
                  <Button
                    key={pick.id}
                    variant="outline"
                    className="min-h-11 rounded-full"
                    onClick={() =>
                      setChoice({ areaId: pick.id, oneOff: false })
                    }
                  >
                    <Dot swatch={pick.swatch} />
                    {t('today.focus.left', {
                      area: pick.name,
                      length: duration(option.minutesLeft),
                    })}
                  </Button>
                ) : null
              })}
            </fieldset>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className="min-h-11 w-full sm:w-auto"
              disabled={!areaId || start.isPending}
              onClick={startTimer}
            >
              <Play aria-hidden="true" />
              {t('today.focus.start')}
            </Button>
            <Segmented
              label={t('today.focus.duration')}
              value={length}
              onValueChange={setLength}
              options={DURATIONS.map((value) => ({
                value,
                label: t(`today.focus.durations.${value}`),
              }))}
              // Five options share a 320 px track: tighter pills so "1س30د" fits.
              className="max-sm:[&_button]:px-0.5 max-sm:[&_button]:text-xs sm:w-auto"
            />
            <div className="flex flex-wrap gap-2 sm:ms-auto">
              <Button
                variant="ghost"
                className="min-h-11"
                onClick={() => setOpened('change')}
              >
                <Repeat aria-hidden="true" />
                {t('today.focus.change')}
              </Button>
              {task ? (
                <Button
                  variant="ghost"
                  className="min-h-11"
                  onClick={() => setOpened('edit')}
                >
                  <Pencil aria-hidden="true" />
                  {t('today.focus.editTask')}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {opened === 'change' ? (
        <ChangeFocusDialog
          areas={areas}
          tasks={taskList}
          value={choice ?? (areaId ? { areaId, taskId: task?.id } : null)}
          onChange={(next) => setChoice({ ...next, oneOff: true })}
          onClose={() => setOpened(null)}
        />
      ) : null}
      {opened === 'edit' && task ? editTask(task, () => setOpened(null)) : null}
    </Panel>
  )
}

function Panel({
  state,
  children,
}: {
  state: FocusState
  children: ReactNode
}) {
  return (
    <section
      aria-label={t('today.focus.label')}
      data-state={state}
      className="flex flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-6"
    >
      {children}
    </section>
  )
}

/** The timer, the dominant element while one runs: ticks each second from `startedAt`, never by counting ticks. */
function RunningTimer({
  timer,
  receivedAt,
  end,
}: {
  timer: TodayTimer
  receivedAt: number
  end: number | null
}) {
  const nowMs = useNow(1000)
  const shown = readout(timer, elapsedSeconds(timer, receivedAt, nowMs))
  // Paused: the digits and the bar dim, the line under them keeps its contrast.
  const paused = timer.pausedAt !== null
  return (
    <div className="flex flex-col gap-2">
      <span
        role="timer"
        aria-label={t('today.focus.timer')}
        dir="ltr"
        className={cn(
          'self-start font-num text-[44px] leading-none tracking-tight',
          shown.over && 'text-warning',
          paused && 'opacity-55',
        )}
      >
        {shown.text}
      </span>
      {shown.progress !== null ? (
        <span
          aria-hidden="true"
          className={cn(
            'block h-1.5 overflow-hidden rounded-full bg-muted',
            paused && 'opacity-55',
          )}
        >
          <span
            className={cn(
              'block h-full rounded-full',
              shown.over ? 'bg-warning' : 'bg-primary',
            )}
            style={{ inlineSize: `${shown.progress * 100}%` }}
          />
        </span>
      ) : null}
      <span
        className={cn(
          'text-sm',
          shown.over ? 'text-warning' : 'text-muted-foreground',
        )}
      >
        {shown.over
          ? t('today.focus.over')
          : end !== null
            ? t('today.focus.endsAt', { time: hm(end % 1440) })
            : t('today.focus.countingUp')}
      </span>
    </div>
  )
}
