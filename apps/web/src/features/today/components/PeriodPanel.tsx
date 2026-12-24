import { Link } from '@tanstack/react-router'
import {
  LayoutGrid,
  Minus,
  Moon,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration, hm, hmRange } from '@/shared/lib/date'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useCreateArea, useDivideBlock, useStartTimer } from '../api/mutations'
import { targetOf } from '../lib/length'
import type { Length } from '../lib/length'
import {
  addPart,
  divisionOf,
  MAX_PARTS,
  openTime,
  partAt,
  placedParts,
  stepPart,
} from '../lib/parts'
import type {
  DayPart,
  TodayArea,
  TodayBlock,
  TodaySession,
  TodayTimer,
} from '../types'
import { AreaStep } from './FocusPicker'

/** Areas offered at once; the rest sit behind "another area". */
const OFFERED = 4

interface PeriodPanelProps {
  block: TodayBlock
  minute: number
  /** In the order Today offers them. */
  areas: TodayArea[]
  /** Those filed under this block, oldest first. */
  sessions: TodaySession[]
  timer: TodayTimer | null
  /** The length chosen on the timer: "start now" uses it too. */
  length: Length
  onSession: (id: string) => void
  onLog: () => void
  onClose: () => void
}

/**
 * A block of today, beside its row. What is left of it can be divided between areas and rest, for today only; once it
 * has started, its area can be started and its work corrected.
 */
export function PeriodPanel({
  block,
  minute,
  areas,
  sessions,
  timer,
  length,
  onSession,
  onLog,
  onClose,
}: PeriodPanelProps) {
  const start = useStartTimer()
  const started = block.start <= minute
  const over = block.end <= minute
  const isNow = started && !over
  const part = isNow ? partAt(divisionOf(block, minute), minute) : undefined
  const area = areas.find((a) => a.id === part?.areaId)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5 px-3 pt-2">
        <h3 className="flex items-center gap-2 text-base font-medium">
          {t(`blocks.${block.name}`)}
          {isNow ? (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs text-primary">
              {t('today.day.now')}
            </span>
          ) : null}
        </h3>
        <p className="text-sm text-muted-foreground">
          {isNow
            ? t('today.block.left', {
                length: duration(block.end - minute),
                to: hm(block.end),
              })
            : t('today.block.range', {
                from: hm(block.start),
                to: hm(block.end),
              })}
        </p>
      </div>
      {area && timer?.areaId !== area.id ? (
        <Button
          className="mx-3 min-h-11 rounded-full"
          disabled={start.isPending}
          onClick={() => {
            start.mutate({
              areaId: area.id,
              targetMinutes: targetOf(length),
              switching: timer !== null,
            })
            onClose()
          }}
        >
          <Play aria-hidden="true" className="fill-current" />
          {t('today.block.startNow', { area: area.name })}
        </Button>
      ) : null}
      {started ? (
        <Worked
          sessions={sessions}
          areas={areas}
          onSession={onSession}
          onLog={onLog}
        />
      ) : null}
      {over ? null : (
        <Divide block={block} minute={minute} areas={areas} titled={isNow} />
      )}
    </div>
  )
}

const LABEL = 'px-3 text-xs text-muted-foreground'

/** The work done in the block, each session to correct, and work that was forgotten. */
function Worked({
  sessions,
  areas,
  onSession,
  onLog,
}: Pick<PeriodPanelProps, 'sessions' | 'areas' | 'onSession' | 'onLog'>) {
  return (
    <div className="flex flex-col">
      {sessions.length > 0 ? (
        <>
          <h4 className={LABEL}>{t('today.block.worked')}</h4>
          <ul className="m-0 flex list-none flex-col p-0">
            {sessions.map((session) => {
              const swatch = areas.find((a) => a.id === session.areaId)?.swatch
              const name = session.areaName ?? t('today.timer.archivedArea')
              return (
                <li key={session.id}>
                  <button
                    type="button"
                    aria-label={t('today.block.session', {
                      area: name,
                      time: hm(session.start),
                      length: duration(session.minutes),
                    })}
                    onClick={() => onSession(session.id)}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-start text-sm hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    {swatch ? <Dot swatch={swatch} className="size-3" /> : null}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {hmRange(
                          session.start,
                          session.start + session.minutes,
                        )}
                        {session.taskTitle ? ` · ${session.taskTitle}` : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs">
                      {duration(session.minutes)}
                    </span>
                    <Pencil
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      ) : null}
      <Button
        variant="ghost"
        className="min-h-11 justify-start rounded-xl px-3 font-normal text-muted-foreground"
        onClick={onLog}
      >
        <Plus aria-hidden="true" />
        {t('today.block.addForgotten')}
      </Button>
    </div>
  )
}

/** The parts of what is left of the block. Saved as they change; an untouched block keeps its suggestion. */
function Divide({
  block,
  minute,
  areas,
  titled,
}: {
  block: TodayBlock
  minute: number
  areas: TodayArea[]
  titled: boolean
}) {
  const [picking, setPicking] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const divide = useDivideBlock()
  const createArea = useCreateArea()
  const { start, parts } = divisionOf(block, minute)
  const length = block.end - start
  const open = openTime(parts, length)
  const nameOf = (areaId: string | null) =>
    areaId === null
      ? t('today.day.rest')
      : (areas.find((area) => area.id === areaId)?.name ??
        t('today.timer.archivedArea'))
  const save = (next: DayPart[] | null) =>
    divide.mutate({ block: block.name, start, parts: next })
  // The control used goes away with what it changes: keep the keyboard in the panel.
  const hold = () => root.current?.focus()
  const pick = (open: boolean) => {
    hold()
    setPicking(open)
  }
  const add = (areaId: string | null) => {
    pick(false)
    save(addPart(parts, areaId, length))
  }
  // Beside itself a part would only repeat: its own + makes it longer.
  const last = parts.at(-1)
  const offered = areas.filter((area) => area.id !== last?.areaId)

  const picker = (
    <div className="flex flex-col gap-2 px-1">
      <AreaStep
        areas={offered}
        tasksOf={() => []}
        pending={createArea.isPending}
        onPick={(area) => add(area.id)}
        onCreate={(name) =>
          createArea.mutate(name, { onSuccess: (area) => add(area.id) })
        }
      />
      <Button
        variant="outline"
        className="min-h-11"
        onClick={() => pick(false)}
      >
        {t('common.cancel')}
      </Button>
    </div>
  )
  const plan = (
    <>
      <div className="flex flex-col gap-1">
        {titled ? <h4 className={LABEL}>{t('today.block.rest')}</h4> : null}
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {placedParts({ start, parts }).map(({ part, index, at }) => (
            <PartRow
              // Parts have no id and never change places: the position names them.
              key={index}
              part={part}
              name={nameOf(part.areaId)}
              area={areas.find((area) => area.id === part.areaId)}
              time={
                part.minutes === block.end - block.start
                  ? t('today.block.whole')
                  : hmRange(at, at + part.minutes)
              }
              shorter={stepPart(parts, index, 'shorter', length)}
              longer={stepPart(parts, index, 'longer', length)}
              onChange={save}
              onRemove={() => {
                hold()
                save(parts.filter((_, i) => i !== index))
              }}
            />
          ))}
        </ul>
        {open > 0 ? (
          <p className="flex min-h-11 items-center justify-between px-3 text-sm text-muted-foreground">
            {t('today.day.free')}
            <span className="text-xs">{duration(open)}</span>
          </p>
        ) : null}
      </div>
      {parts.length < MAX_PARTS ? (
        <div className="flex flex-col gap-2 px-3">
          <h4 className="text-xs text-muted-foreground">
            {t('today.block.add')}
          </h4>
          <div className="flex flex-wrap gap-2">
            {offered.slice(0, OFFERED).map((area) => (
              <Chip key={area.id} onClick={() => add(area.id)}>
                <Dot swatch={area.swatch} />
                <span className="max-w-40 truncate">{area.name}</span>
              </Chip>
            ))}
            {last?.areaId === null ? null : (
              <Chip onClick={() => add(null)}>
                <Moon aria-hidden="true" />
                {t('today.day.rest')}
              </Chip>
            )}
            <Chip onClick={() => pick(true)}>
              <LayoutGrid aria-hidden="true" />
              {t('today.block.otherArea')}
            </Chip>
          </div>
        </div>
      ) : null}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 px-3">
        <p className="text-xs text-muted-foreground">
          {t('today.block.todayOnly')}{' '}
          <Link
            to="/settings"
            className="inline-flex min-h-11 items-center text-primary underline-offset-4 hover:underline"
          >
            {t('today.block.usual')}
          </Link>
        </p>
        {block.division ? (
          <Button
            variant="ghost"
            className="-me-2 min-h-11 px-2 text-xs text-primary"
            onClick={() => save(null)}
          >
            <RotateCcw aria-hidden="true" />
            {t('today.block.reset')}
          </Button>
        ) : null}
      </div>
    </>
  )
  return (
    <div
      ref={root}
      tabIndex={-1}
      className={cn(
        'flex flex-col gap-3 outline-none',
        titled && 'border-t pt-3',
      )}
    >
      {picking ? picker : plan}
    </div>
  )
}

function Chip({
  onClick,
  children,
}: {
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      variant="outline"
      className="min-h-11 rounded-full px-4"
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

function PartRow({
  part,
  name,
  area,
  time,
  shorter,
  longer,
  onChange,
  onRemove,
}: {
  part: DayPart
  name: string
  /** `undefined` for rest, and once the area is archived. */
  area: TodayArea | undefined
  time: string
  /** The parts after one step; `null` at the limit. */
  shorter: DayPart[] | null
  longer: DayPart[] | null
  onChange: (parts: DayPart[]) => void
  onRemove: () => void
}) {
  const step = (
    label: string,
    next: DayPart[] | null,
    icon: React.ReactNode,
  ) => (
    // At a limit it stays focusable, so keyboard focus is not lost (as Stepper).
    <Button
      variant="ghost"
      size="icon"
      className="size-11 rounded-full aria-disabled:opacity-40"
      aria-label={label}
      aria-disabled={next === null}
      onClick={() => next && onChange(next)}
    >
      {icon}
    </Button>
  )
  return (
    <li
      className={cn(
        'flex min-h-14 items-center gap-2.5 rounded-xl ps-3',
        area ? SWATCH_SOFT[area.swatch] : 'bg-background',
      )}
    >
      {area ? (
        <Dot swatch={area.swatch} className="size-3" />
      ) : part.areaId === null ? (
        <Moon aria-hidden="true" className="size-4 text-muted-foreground" />
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{name}</span>
        <span className="text-xs text-muted-foreground">{time}</span>
      </span>
      {/* Left to right like every stepper: minus, length, plus. */}
      <span
        dir="ltr"
        className="flex shrink-0 items-center rounded-full border bg-card"
      >
        {step(
          t('today.block.shorter', { what: name }),
          shorter,
          <Minus aria-hidden="true" />,
        )}
        <output dir="auto" className="min-w-14 text-center text-xs font-medium">
          {duration(part.minutes)}
        </output>
        {step(
          t('today.block.longer', { what: name }),
          longer,
          <Plus aria-hidden="true" />,
        )}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="-ms-2 size-11 text-muted-foreground"
        aria-label={t('today.block.remove', { what: name })}
        onClick={onRemove}
      >
        <X aria-hidden="true" />
      </Button>
    </li>
  )
}
