import { Clock, LayoutGrid, Pause, Play, Plus, Square } from 'lucide-react'
import type { ReactNode } from 'react'
import { useRef, useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from '@/shared/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { useReplay } from '@/shared/hooks/use-replay'
import { useNow } from '@/shared/hooks/use-now'
import { useSmoothHeight } from '@/shared/hooks/use-smooth-height'
import { t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import { SWATCH_INK, SWATCH_SOFT } from '@/shared/lib/swatch'
import { countdownEnd, elapsedSeconds, readout } from '@/shared/lib/timer'
import { cn } from '@/shared/lib/utils'
import {
  useCreateArea,
  useCreateTask,
  usePauseTimer,
  useResumeTimer,
  useSetTimerTask,
  useStartTimer,
  useStopTimer,
} from '../api/mutations'
import { offeredAreas } from '../lib/areas'
import type { AreaToday } from '../lib/areas'
import { LENGTHS, OPEN, targetOf } from '../lib/length'
import type { Length } from '../lib/length'
import { nextPrayer, whereIsNow } from '../lib/now'
import type { TodayArea, TodayTask, TodayTimer, TodayView } from '../types'
import { AreaStep, TaskStep } from './FocusPicker'
import { TimerRing } from './TimerRing'

/** Areas offered as panels under the timer; the rest sit behind "all areas". */
const OFFERED = 3
/** A prayer warning shows this many minutes before the adhan (domain rule). */
const PRAYER_SOON = 15

const lengthLabel = (length: Length) =>
  length === OPEN ? t('today.timer.open') : duration(Number(length))

/** What the picker asks: an area, the task to start it with, or another task for the running session. */
type Asking =
  | { step: 'area' }
  | { step: 'start'; area: TodayArea }
  | { step: 'task' }
  | null

interface TimerCardProps {
  view: TodayView
  minute: number
  /** When Today was received (ms): the timer moves on from it with the device clock. */
  receivedAt: number
  areas: TodayArea[]
  /** The tasks list query: a timer names its task by id only. */
  tasks: { data?: TodayTask[]; error: unknown; refetch: () => unknown }
  /** "Finished «task»?" after a stop (sessions feature); renders nothing without a question. */
  finishQuestion: ReactNode
  length: Length
  onLength: (length: Length) => void
}

/**
 * The timer, and the areas as coloured panels. Starting asks for the area (then, when it has any, an optional task);
 * a panel starts its area at once. Nothing is chosen beforehand, and nothing is ever stopped for a prayer.
 */
export function TimerCard({
  view,
  minute,
  receivedAt,
  areas,
  tasks,
  finishQuestion,
  length,
  onLength,
}: TimerCardProps) {
  const [asking, setAsking] = useState<Asking>(null)
  // The control that opened the picker: focus goes back to it.
  const opener = useRef<HTMLElement | null>(null)
  const start = useStartTimer()
  const setTask = useSetTimerTask()
  const createArea = useCreateArea()
  const createTask = useCreateTask()
  const pending =
    start.isPending ||
    setTask.isPending ||
    createArea.isPending ||
    createTask.isPending

  const { timer } = view
  // A session that starts, stops or moves to another area changes what the panel says.
  const panel = useReplay<HTMLDivElement>(timer?.areaId)
  const picker = useSmoothHeight<HTMLDivElement>()
  const current = areas.find((area) => area.id === timer?.areaId)
  const others = offeredAreas(view, areas).filter(
    (area) => area.id !== timer?.areaId,
  )
  const openTasks = (areaId: string) =>
    (tasks.data ?? []).filter((task) => task.areaId === areaId && !task.done)

  const ask = (next: Asking) => {
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    setAsking(next)
  }
  const begin = (areaId: string, taskId: string | null = null) => {
    setAsking(null)
    start.mutate({
      areaId,
      taskId: taskId ?? undefined,
      targetMinutes: targetOf(length),
      switching: timer !== null,
    })
  }

  // The next adhan within 15 minutes, or a session that would end after it.
  const next = nextPrayer(view, minute)
  const end = timer
    ? countdownEnd(timer, view.serverMinute, minute)
    : length === OPEN
      ? null
      : minute + Number(length)
  const warning = !next
    ? null
    : next.minutesLeft <= PRAYER_SOON
      ? t('today.timer.soon', {
          prayer: t(`prayers.${next.prayer.name}`),
          minutes: next.minutesLeft,
        })
      : end !== null && end > next.prayer.minute
        ? t('today.timer.pastPrayer', {
            time: hm(Math.floor(end) % 1440),
            prayer: t(`prayers.${next.prayer.name}`),
            prayerTime: hm(next.prayer.minute),
          })
        : null

  const now = whereIsNow(view, minute)
  return (
    <section
      aria-label={t('today.timer.label')}
      data-state={
        timer ? (timer.pausedAt === null ? 'running' : 'paused') : 'idle'
      }
      className="@container flex min-w-0 flex-1 flex-col gap-3 rounded-2xl border bg-card p-3"
    >
      <Popover
        open={asking !== null}
        onOpenChange={(open) => (open ? undefined : setAsking(null))}
      >
        <div className="flex flex-1 flex-col gap-2">
          <PopoverAnchor asChild>
            <div
              ref={panel}
              className={cn(
                'flex min-w-0 flex-1 flex-col items-center gap-4 rounded-xl p-4 transition-colors duration-(--motion-move) @sm:flex-row @2xl:min-h-64 @2xl:justify-center @2xl:gap-12 @2xl:py-6 @2xl:[container-type:size]',
                current ? SWATCH_SOFT[current.swatch] : 'bg-background',
              )}
            >
              {timer ? (
                <Running
                  timer={timer}
                  receivedAt={receivedAt}
                  end={end}
                  area={current}
                  tasks={tasks}
                  onAskTask={() => ask({ step: 'task' })}
                />
              ) : (
                <>
                  <TimerRing progress={0} className="text-muted-foreground">
                    <Digits>
                      {
                        readout(
                          {
                            startedAt: 0,
                            targetMinutes:
                              length === OPEN ? null : Number(length),
                            pausedAt: null,
                            pausedSeconds: 0,
                            serverNow: 0,
                          },
                          0,
                        ).text
                      }
                    </Digits>
                    <span className="text-xs text-muted-foreground">
                      {end === null
                        ? t('today.timer.countingUp')
                        : t('today.timer.endsAt', { time: hm(end % 1440) })}
                    </span>
                  </TimerRing>
                  <div className="flex min-w-0 flex-1 flex-col gap-4 self-stretch @sm:justify-center @2xl:min-w-64 @2xl:flex-none @2xl:gap-6">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-xl font-medium @2xl:text-2xl">
                        {t('today.timer.question')}
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {now.kind === 'prayer'
                          ? t('today.timer.prayer', {
                              prayer: t(`prayers.${now.prayer.name}`),
                            })
                          : t('today.timer.hint')}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        className="min-h-11 rounded-full px-5 max-sm:flex-1"
                        disabled={pending}
                        aria-haspopup="dialog"
                        onClick={() => ask({ step: 'area' })}
                      >
                        <Play aria-hidden="true" className="fill-current" />
                        {t('today.timer.start')}
                      </Button>
                      <Select
                        value={length}
                        onValueChange={(value) => onLength(value as Length)}
                      >
                        <SelectTrigger
                          aria-label={t('today.timer.length')}
                          className="rounded-full bg-card px-4 data-[size=default]:h-11 max-sm:flex-1"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" sideOffset={4}>
                          {LENGTHS.map((value) => (
                            <SelectItem
                              key={value}
                              value={value}
                              className="min-h-11"
                            >
                              {lengthLabel(value)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}
            </div>
          </PopoverAnchor>
          <ul
            aria-label={t('today.areas.label')}
            data-guide="start"
            className="m-0 grid rounded-xl list-none grid-cols-1 gap-2 p-0 @xs:grid-cols-2 @2xl:grid-cols-4"
          >
            {others.slice(0, OFFERED).map((area) => (
              <li key={area.id} data-area={area.id} className="flex">
                <AreaPanel
                  area={area}
                  switching={timer !== null}
                  disabled={pending}
                  onClick={() => begin(area.id)}
                />
              </li>
            ))}
            <li className="flex only:col-span-full">
              <button
                type="button"
                aria-haspopup="dialog"
                disabled={pending}
                onClick={() => ask({ step: 'area' })}
                className={cn(PANEL, 'border bg-card hover:bg-muted')}
              >
                <LayoutGrid
                  aria-hidden="true"
                  className="size-5 shrink-0 text-muted-foreground"
                />
                <span className="text-sm font-medium">
                  {t('today.areas.all')}
                </span>
                <PanelIcon className="bg-background">
                  <Plus aria-hidden="true" className="size-4" />
                </PanelIcon>
              </button>
            </li>
          </ul>
        </div>
        <PopoverContent
          ref={picker}
          align="end"
          collisionPadding={16}
          aria-label={t(
            asking?.step === 'area'
              ? 'today.picker.area'
              : 'today.picker.session',
          )}
          className="flex max-h-[min(28rem,var(--radix-popover-content-available-height))] w-[min(25rem,calc(100vw-2rem))] flex-col rounded-2xl p-3"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            opener.current?.focus()
          }}
        >
          {asking?.step === 'area' ? (
            <AreaStep
              areas={others}
              tasksOf={openTasks}
              pending={pending}
              onPick={(area) =>
                openTasks(area.id).length > 0
                  ? setAsking({ step: 'start', area })
                  : begin(area.id)
              }
              onCreate={(name) =>
                createArea.mutate(name, {
                  onSuccess: (area) => begin(area.id),
                })
              }
            />
          ) : asking?.step === 'start' ? (
            <TaskStep
              area={asking.area}
              tasks={openTasks(asking.area.id)}
              pending={pending}
              mode={{ starting: true }}
              onPick={(taskId) => begin(asking.area.id, taskId)}
              onCreate={(title) =>
                createTask.mutate(
                  { title, areaId: asking.area.id },
                  { onSuccess: (task) => begin(task.areaId, task.id) },
                )
              }
              onBack={() => setAsking({ step: 'area' })}
            />
          ) : asking?.step === 'task' && timer && current ? (
            <TaskStep
              area={current}
              tasks={openTasks(current.id)}
              pending={pending}
              mode={{ starting: false, selected: timer.taskId }}
              onPick={(taskId) => {
                setAsking(null)
                if (taskId !== timer.taskId) {
                  setTask.mutate(taskId)
                }
              }}
              onCreate={(title) =>
                createTask.mutate(
                  { title, areaId: current.id },
                  {
                    onSuccess: (task) => {
                      setAsking(null)
                      setTask.mutate(task.id)
                    },
                  },
                )
              }
            />
          ) : null}
        </PopoverContent>
      </Popover>
      {warning ? (
        <p className="flex items-center gap-2 rounded-lg bg-warning/10 px-3 py-2 text-sm">
          <Clock aria-hidden="true" className="size-4 shrink-0 text-warning" />
          {warning}
        </p>
      ) : null}
      {timer ? null : finishQuestion}
    </section>
  )
}

const PANEL =
  'flex min-h-14 w-full min-w-0 items-center gap-2 rounded-xl p-3 text-start transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60 @2xl:min-h-20'

function PanelIcon({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={cn(
        'ms-auto flex size-9 shrink-0 items-center justify-center rounded-full bg-card',
        className,
      )}
    >
      {children}
    </span>
  )
}

/** One area in its colour: one tap starts it, or moves the running session on to it. */
function AreaPanel({
  area,
  switching,
  disabled,
  onClick,
}: {
  area: AreaToday
  switching: boolean
  disabled: boolean
  onClick: () => void
}) {
  const today =
    area.minutes > 0 ? duration(area.minutes) : t('today.areas.notStarted')
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={t(
        switching ? 'today.areas.switchTo' : 'today.areas.startOn',
        { area: area.name, length: today },
      )}
      onClick={onClick}
      className={cn(
        PANEL,
        SWATCH_SOFT[area.swatch],
        'group hover:brightness-95',
      )}
    >
      <Dot swatch={area.swatch} className="size-3" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="line-clamp-2 text-sm font-medium break-words">
          {area.name}
        </span>
        <span className="text-xs text-foreground/75">{today}</span>
      </span>
      <PanelIcon className="transition-transform group-hover:scale-110">
        <Play aria-hidden="true" className="size-3.5 fill-current" />
      </PanelIcon>
    </button>
  )
}

function Digits({ children, ...props }: { children: string; role?: string }) {
  return (
    <span
      {...props}
      dir="ltr"
      className={cn(
        'font-num leading-none font-medium tracking-tight',
        // Hours add two characters: a step smaller keeps them inside the ring.
        children.length > 5
          ? 'text-xl @2xl:text-[clamp(1.875rem,10cqh,2.75rem)]'
          : 'text-3xl @2xl:text-[clamp(2.25rem,12cqh,3.25rem)]',
      )}
    >
      {children}
    </span>
  )
}

/** The running session: ticks each second from `startedAt`, never by counting ticks. */
function Running({
  timer,
  receivedAt,
  end,
  area,
  tasks,
  onAskTask,
}: {
  timer: TodayTimer
  receivedAt: number
  end: number | null
  /** `undefined` once the area is archived. */
  area: TodayArea | undefined
  tasks: TimerCardProps['tasks']
  onAskTask: () => void
}) {
  const pause = usePauseTimer()
  const resume = useResumeTimer()
  const stop = useStopTimer()
  const elapsed = elapsedSeconds(timer, receivedAt, useNow(receivedAt, 1000))
  const shown = readout(timer, elapsed)
  const paused = timer.pausedAt !== null
  const task = tasks.data?.find((entry) => entry.id === timer.taskId)
  return (
    <>
      <TimerRing
        // An open session has no end: the ring goes round once an hour.
        progress={shown.progress ?? (elapsed % 3600) / 3600}
        isStarted
        className={cn(
          area ? SWATCH_INK[area.swatch] : 'text-muted-foreground',
          paused && 'opacity-55',
        )}
      >
        <Digits role="timer" aria-label={t('today.timer.label')}>
          {shown.text}
        </Digits>
        <span className="text-xs text-foreground/75">
          {paused
            ? t('today.timer.paused')
            : shown.over
              ? t('today.timer.over')
              : end === null
                ? t('today.timer.countingUp')
                : t('today.timer.endsAt', { time: hm(Math.floor(end) % 1440) })}
        </span>
      </TimerRing>
      <div className="flex min-w-0 flex-1 flex-col gap-4 self-stretch @sm:justify-center @2xl:min-w-64 @2xl:flex-none @2xl:gap-6">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-xl font-medium break-words @2xl:max-w-80 @2xl:text-2xl">
            {area?.name ?? t('today.timer.archivedArea')}
          </h2>
          {tasks.error && !tasks.data ? (
            <div role="alert" className="flex flex-wrap items-center gap-x-2">
              <span className="text-sm">{t('today.timer.tasksFailed')}</span>
              <Button
                variant="link"
                className="min-h-11 px-0"
                onClick={() => void tasks.refetch()}
              >
                {t('common.retry')}
              </Button>
            </div>
          ) : tasks.data && area ? (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={
                task
                  ? t('today.timer.changeTaskOf', { task: task.title })
                  : undefined
              }
              onClick={onAskTask}
              className="flex min-h-11 items-center gap-2 self-start rounded-md text-start text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {task ? (
                <>
                  <span className="line-clamp-2 break-words">{task.title}</span>
                  <span className="shrink-0 font-medium text-primary">
                    {t('today.timer.changeTask')}
                  </span>
                </>
              ) : (
                <>
                  <Plus aria-hidden="true" className="size-4 shrink-0" />
                  {t('today.timer.addTask')}
                </>
              )}
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            className="min-h-11 rounded-full px-3.5 max-sm:flex-1"
            disabled={pause.isPending || resume.isPending}
            onClick={() => (paused ? resume : pause).mutate()}
          >
            {paused ? (
              <Play
                aria-hidden="true"
                className="animate-in fade-in-0 zoom-in-50"
              />
            ) : (
              <Pause
                aria-hidden="true"
                className="animate-in fade-in-0 zoom-in-50"
              />
            )}
            {t(paused ? 'today.timer.resume' : 'today.timer.pause')}
          </Button>
          <Button
            variant="outline"
            className="min-h-11 rounded-full bg-card px-3.5 max-sm:flex-1"
            disabled={stop.isPending}
            onClick={() => stop.mutate()}
          >
            <Square aria-hidden="true" />
            {t('today.timer.stop')}
          </Button>
        </div>
      </div>
    </>
  )
}
