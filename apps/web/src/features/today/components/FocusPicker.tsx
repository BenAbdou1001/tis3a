import { Check, Play, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { t } from '@/shared/i18n/t'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { TodayArea, TodayTask } from '../types'

const AREA_MAX = 40
const TASK_MAX = 200

const same = (a: string, b: string) =>
  a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
const holds = (text: string, query: string) =>
  text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())

interface AreaStepProps {
  areas: TodayArea[]
  /** Open tasks of an area. */
  tasksOf: (areaId: string) => TodayTask[]
  pending: boolean
  onPick: (area: TodayArea) => void
  onCreate: (name: string) => void
}

/** "على ماذا ستعمل؟": every area, none chosen beforehand; a name that is not there yet becomes a new one. */
export function AreaStep({
  areas,
  tasksOf,
  pending,
  onPick,
  onCreate,
}: AreaStepProps) {
  const [query, setQuery] = useState('')
  const shown = areas.filter((area) => holds(area.name, query))
  const name = query.trim()
  const isNew = name !== '' && !areas.some((area) => same(area.name, name))
  return (
    <Step
      title={t('today.picker.area')}
      search={t('today.picker.searchArea')}
      maxLength={AREA_MAX}
      query={query}
      onQuery={setQuery}
    >
      {areas.length === 0 && !isNew ? (
        <p className="px-2 py-3 text-sm text-muted-foreground">
          {t('today.picker.noAreas')}
        </p>
      ) : null}
      {shown.map((area) => {
        const count = tasksOf(area.id).length
        return (
          <Row
            key={area.id}
            tile={<AreaTile area={area} />}
            note={count > 0 ? t('today.picker.tasks', { count }) : undefined}
            disabled={pending}
            onClick={() => onPick(area)}
          >
            {area.name}
          </Row>
        )
      })}
      {isNew ? (
        <Row
          tile={<PlainTile icon={<Plus aria-hidden="true" />} />}
          disabled={pending}
          onClick={() => onCreate(name)}
        >
          {t('today.picker.newArea', { name })}
        </Row>
      ) : null}
    </Step>
  )
}

interface TaskStepProps {
  area: TodayArea
  tasks: TodayTask[]
  pending: boolean
  /** `starting`: picking starts the timer. Else the session runs and its task (or none) is `selected`. */
  mode: { starting: true } | { starting: false; selected: string | null }
  /** `null`: no task. */
  onPick: (taskId: string | null) => void
  onCreate: (title: string) => void
  onBack?: () => void
}

/** The optional task of a session: none comes first, then the area's open tasks; a new one can be typed. */
export function TaskStep({
  area,
  tasks,
  pending,
  mode,
  onPick,
  onCreate,
  onBack,
}: TaskStepProps) {
  const [query, setQuery] = useState('')
  const shown = tasks.filter((task) => holds(task.title, query))
  const title = query.trim()
  const isNew = title !== '' && !tasks.some((task) => same(task.title, title))
  const isSelected = (id: string | null) =>
    !mode.starting && mode.selected === id
  const row = (id: string | null, tile: ReactNode, label: string) => (
    <Row
      key={id}
      tile={tile}
      selected={isSelected(id)}
      note={isSelected(id) ? t('today.picker.selected') : undefined}
      disabled={pending}
      onClick={() => onPick(id)}
    >
      {label}
    </Row>
  )
  return (
    <Step
      title={mode.starting ? area.name : t('today.picker.session')}
      search={t('today.picker.searchTask')}
      maxLength={TASK_MAX}
      query={query}
      onQuery={setQuery}
      onBack={onBack}
    >
      {row(
        null,
        <PlainTile
          icon={
            mode.starting ? (
              <Play aria-hidden="true" />
            ) : isSelected(null) ? (
              <Check aria-hidden="true" />
            ) : null
          }
        />,
        t(mode.starting ? 'today.picker.startWithout' : 'today.picker.without'),
      )}
      {shown.length > 0 ? (
        <p className="px-2 pt-2 pb-1 text-xs text-muted-foreground">
          {t(
            mode.starting ? 'today.picker.startWith' : 'today.picker.tasksOf',
            {
              area: area.name,
            },
          )}
        </p>
      ) : null}
      {shown.map((task) => row(task.id, <AreaTile area={area} />, task.title))}
      {isNew ? (
        <Row
          tile={<PlainTile icon={<Plus aria-hidden="true" />} />}
          disabled={pending}
          onClick={() => onCreate(title)}
        >
          {t('today.picker.newTask', { name: title })}
        </Row>
      ) : null}
    </Step>
  )
}

function Step({
  title,
  search,
  maxLength,
  query,
  onQuery,
  onBack,
  children,
}: {
  title: string
  search: string
  maxLength: number
  query: string
  onQuery: (query: string) => void
  onBack?: () => void
  children: ReactNode
}) {
  return (
    <div className="flex min-h-0 animate-in flex-col gap-2 fade-in-0 slide-in-from-bottom-2">
      <div className="flex min-h-11 items-center justify-between gap-2 ps-2">
        <h3 className="min-w-0 truncate font-medium">{title}</h3>
        {onBack ? (
          <Button
            variant="ghost"
            className="min-h-11 text-primary"
            onClick={onBack}
          >
            {t('today.picker.back')}
          </Button>
        ) : null}
      </div>
      <Input
        aria-label={search}
        placeholder={search}
        value={query}
        maxLength={maxLength}
        autoComplete="off"
        onChange={(event) => onQuery(event.target.value)}
        className="h-11 shrink-0"
      />
      <div className="flex min-h-0 flex-col overflow-y-auto">{children}</div>
    </div>
  )
}

function Row({
  tile,
  note,
  selected,
  disabled,
  onClick,
  children,
}: {
  tile: ReactNode
  note?: string
  selected?: boolean
  disabled: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-current={selected || undefined}
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-12 w-full shrink-0 items-center gap-3 rounded-lg px-2 py-1 text-start hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
    >
      {tile}
      <span className="min-w-0 flex-1 text-sm font-medium break-words">
        {children}
      </span>
      {note ? (
        <span className="shrink-0 text-xs text-muted-foreground">{note}</span>
      ) : null}
    </button>
  )
}

const TILE = 'flex size-9 shrink-0 items-center justify-center rounded-lg'

function AreaTile({ area }: { area: TodayArea }) {
  return (
    <span className={cn(TILE, SWATCH_SOFT[area.swatch])}>
      <Dot swatch={area.swatch} />
    </span>
  )
}

function PlainTile({ icon }: { icon: ReactNode }) {
  return (
    <span className={cn(TILE, 'bg-background [&_svg]:size-4')}>{icon}</span>
  )
}
