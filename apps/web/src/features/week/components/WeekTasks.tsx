import { Plus } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { ListSheet } from '@/shared/components/common/ListSheet'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Input } from '@/shared/components/ui/input'
import { useListMotion } from '@/shared/hooks/use-list-motion'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import { useAddTask } from '../api/mutations'
import type { WeekArea, WeekTask, WeekView } from '../types'

/** Tasks on the page itself; the list holds them all. */
const SHOWN = 3
/** Longest title (as the API's task rule). */
const TITLE_MAX = 200

interface WeekTasksProps {
  view: WeekView
  /** The area in view; `undefined`: the goal of the week and its tasks. */
  area: WeekArea | undefined
  onToggle: (task: WeekTask, done: boolean) => void
  onEdit: (task: WeekTask) => void
  /** A goal task needs its area: the task editor asks for it. */
  onAddGoalTask: () => void
}

/** The goal of the week or the tasks of an area: the first open ones, and the whole list beside the page. */
export function WeekTasks({
  view,
  area,
  onToggle,
  onEdit,
  onAddGoalTask,
}: WeekTasksProps) {
  const [listing, setListing] = useState(false)
  const firsts = useListMotion<HTMLUListElement>()
  const opens = useListMotion<HTMLUListElement>()
  const dones = useListMotion<HTMLUListElement>()
  if (!area && !view.plan) {
    return null
  }
  const tasks = area ? area.tasks : (view.plan?.goalTasks ?? [])
  // The tasks of this week come first; the others of the area follow.
  const open = tasks
    .filter((task) => !task.done)
    .sort((a, b) => Number(b.thisWeek) - Number(a.thisWeek))
  const done = tasks.filter((task) => task.done)
  // A past week shows what was done in it.
  const shown = view.isPast ? done : open
  const title = area
    ? t('week.tasks.of', { area: area.name })
    : t('week.tasks.goal')
  const row = (task: WeekTask, full = false) => (
    <TaskLine
      key={task.id}
      task={task}
      full={full}
      onToggle={(checked) => onToggle(task, checked)}
      onEdit={() => onEdit(task)}
    />
  )
  const canAdd = !view.isPast
  const add = () => (area ? setListing(true) : onAddGoalTask())

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-lg font-medium">{title}</h3>
      {area ? null : (
        <p className="text-[19px] leading-8 text-pretty break-words">
          {view.plan?.goal}
        </p>
      )}
      <ul
        ref={firsts}
        className="relative m-0 flex list-none flex-col divide-y divide-foreground/10 p-0"
      >
        {/* A row too, so the last task is seen leaving. */}
        {shown.length === 0 ? (
          <li data-empty className="py-2 text-muted-foreground">
            {t(
              view.isPast
                ? 'week.tasks.emptyPast'
                : done.length > 0
                  ? 'week.tasks.allDone'
                  : area
                    ? 'week.tasks.empty'
                    : 'week.tasks.emptyGoal',
            )}
          </li>
        ) : null}
        {shown.slice(0, SHOWN).map((task) => row(task))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        {canAdd ? (
          <Button
            variant="ghost"
            className="-ms-3 min-h-11 text-primary"
            onClick={add}
          >
            <Plus aria-hidden="true" />
            {t('week.tasks.add')}
          </Button>
        ) : null}
        {tasks.length > 0 ? (
          <Button
            variant="ghost"
            className="ms-auto -me-3 min-h-11 text-primary"
            onClick={() => setListing(true)}
          >
            {t('week.tasks.all', { count: tasks.length })}
          </Button>
        ) : null}
      </div>
      {listing ? (
        <ListSheet
          title={
            <>
              {area ? <Dot swatch={area.swatch} className="size-3" /> : null}
              <span className="min-w-0 truncate">{title}</span>
            </>
          }
          onClose={() => setListing(false)}
        >
          {!canAdd ? null : area ? (
            <AddTask areaId={area.id} />
          ) : (
            <Button
              variant="outline"
              className="min-h-12 rounded-xl"
              onClick={() => {
                setListing(false)
                onAddGoalTask()
              }}
            >
              <Plus aria-hidden="true" />
              {t('week.tasks.add')}
            </Button>
          )}
          {open.length > 0 ? (
            <ul
              ref={opens}
              className="relative m-0 flex list-none flex-col divide-y p-0"
            >
              {open.map((task) => row(task, true))}
            </ul>
          ) : null}
          {done.length > 0 ? (
            <section className="flex flex-col gap-1">
              <h3 className="text-sm text-muted-foreground">
                {t('week.tasks.done')}
              </h3>
              <ul
                ref={dones}
                className="relative m-0 flex list-none flex-col divide-y p-0"
              >
                {done.map((task) => row(task, true))}
              </ul>
            </section>
          ) : null}
        </ListSheet>
      ) : null}
    </section>
  )
}

function TaskLine({
  task,
  full,
  onToggle,
  onEdit,
}: {
  task: WeekTask
  /** The whole title; on the page a long one stops after two lines. */
  full: boolean
  onToggle: (done: boolean) => void
  onEdit: () => void
}) {
  // A done task goes at once: the tick shows on the row as it leaves.
  const [ticked, setTicked] = useState(false)
  return (
    <li className="flex min-h-14 items-start gap-1 py-1.5">
      <span className="-ms-2.5 flex size-11 shrink-0 items-center justify-center">
        {/* The pseudo-element widens the hit area to 44 px around the 24 px box. */}
        <Checkbox
          className="relative size-6 rounded-[7px] bg-card after:absolute after:-inset-2.5 after:content-['']"
          checked={task.done || ticked}
          onCheckedChange={(checked) => {
            setTicked(checked === true)
            onToggle(checked === true)
          }}
          aria-label={t('week.tasks.markDone', { title: task.title })}
        />
      </span>
      <button
        type="button"
        onClick={onEdit}
        className="min-h-11 min-w-0 flex-1 rounded-lg px-1 py-2 text-start hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span
          className={cn(
            'break-words',
            !full && 'line-clamp-2',
            task.done && 'text-muted-foreground line-through',
          )}
        >
          {task.title}
        </span>
      </button>
    </li>
  )
}

function AddTask({ areaId }: { areaId: string }) {
  const [title, setTitle] = useState('')
  const add = useAddTask()
  const id = useId()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const line = title.trim()
    if (!line || add.isPending) {
      return
    }
    // The line stays in the field until it is saved: a failed save loses nothing.
    add.mutate({ title: line, areaId }, { onSuccess: () => setTitle('') })
  }
  return (
    <form onSubmit={submit} className="flex gap-2">
      <label htmlFor={id} className="sr-only">
        {t('week.tasks.new')}
      </label>
      <Input
        id={id}
        value={title}
        maxLength={TITLE_MAX}
        autoComplete="off"
        placeholder={t('week.tasks.placeholder')}
        onChange={(event) => setTitle(event.target.value)}
        className="h-12 min-w-0 flex-1"
      />
      <Button
        type="submit"
        size="icon"
        variant="outline"
        className="size-12 shrink-0"
        aria-label={t('week.tasks.add')}
        disabled={!title.trim() || add.isPending}
      >
        <Plus aria-hidden="true" />
      </Button>
    </form>
  )
}
