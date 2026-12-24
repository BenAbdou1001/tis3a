import { Link } from '@tanstack/react-router'
import { LayoutGrid, Minus, Moon, Plus, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { useSmoothHeight } from '@/shared/hooks/use-smooth-height'
import { t } from '@/shared/i18n/t'
import { duration, hmRange } from '@/shared/lib/date'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useCreateArea, useDivideBlock } from '../api/mutations'
import {
  addPart,
  divisionOf,
  MAX_PARTS,
  openTime,
  placedParts,
  stepPart,
} from '../lib/parts'
import type { DayPart, TodayArea, TodayBlock } from '../types'
import { AreaStep } from './FocusPicker'

/** Areas offered at once; the rest sit behind "another area". */
const OFFERED = 4

interface BlockPartsProps {
  block: TodayBlock
  /** The minute of the day the block is looked at from; 0 on a coming day. */
  minute: number
  areas: TodayArea[]
  /** Under the work already done: with its own title. */
  titled: boolean
  /** The day, `YYYY-MM-DD`; today when absent. */
  date?: string
}

/** The parts of what is left of the block. Saved as they change; an untouched block keeps its suggestion. */
export function BlockParts({
  block,
  minute,
  areas,
  titled,
  date,
}: BlockPartsProps) {
  const [picking, setPicking] = useState(false)
  const root = useSmoothHeight<HTMLDivElement>()
  const divide = useDivideBlock(date)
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
        {titled ? (
          <h4 className="px-3 text-xs text-muted-foreground">
            {t('today.block.rest')}
          </h4>
        ) : null}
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
            search={{ section: 'day' }}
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
  children: ReactNode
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
  const step = (label: string, next: DayPart[] | null, icon: ReactNode) => (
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
