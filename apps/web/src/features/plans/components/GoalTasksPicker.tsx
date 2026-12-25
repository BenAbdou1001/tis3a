import { useRef, useState } from 'react'
import { Check, Plus, X } from 'lucide-react'
import { Collapse } from '@/shared/components/common/Collapse'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { t } from '@/shared/i18n/t'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { PlanArea, PlanTask } from '../types'

const TITLE_MAX_LENGTH = 200

interface GoalTasksPickerProps {
  areas: readonly PlanArea[]
  tasks: readonly PlanTask[]
  pickedIds: readonly string[]
  newTitles: readonly string[]
  onPickedChange: (ids: string[]) => void
  onNewChange: (titles: string[]) => void
}

/** The goal's tasks as chips; "add a task" opens one field that finds an open task or writes a new one. */
export function GoalTasksPicker({
  areas,
  tasks,
  pickedIds,
  newTitles,
  onPickedChange,
  onNewChange,
}: GoalTasksPickerProps) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const field = useRef<HTMLInputElement>(null)
  // A removed chip unmounts its button: focus moves to one that stays.
  const addButton = useRef<HTMLButtonElement>(null)
  const areaOf = (task: PlanTask) =>
    areas.find((area) => area.id === task.areaId)
  const needle = text.trim().toLowerCase()
  const found = tasks.filter(
    (task) =>
      !pickedIds.includes(task.id) &&
      areaOf(task) &&
      task.title.toLowerCase().includes(needle),
  )
  const chips = [
    ...tasks
      .filter((task) => pickedIds.includes(task.id))
      .map((task) => ({
        key: task.id,
        title: task.title,
        swatch: areaOf(task)?.swatch,
        remove: () => onPickedChange(pickedIds.filter((id) => id !== task.id)),
      })),
    ...newTitles.map((title) => ({
      key: `new:${title}`,
      title,
      swatch: undefined,
      remove: () => onNewChange(newTitles.filter((entry) => entry !== title)),
    })),
  ]
  const pick = (task: PlanTask) => {
    onPickedChange([...pickedIds, task.id])
    setText('')
    field.current?.focus()
  }
  const addNew = () => {
    const title = text.trim()
    // The same words as an open task mean that task.
    const same = found.find((task) => task.title.toLowerCase() === needle)
    if (same) {
      pick(same)
      return
    }
    if (title && !newTitles.includes(title)) {
      onNewChange([...newTitles, title])
    }
    setText('')
    field.current?.focus()
  }

  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <span id="goal-tasks" className="pe-2 text-muted-foreground">
          {t('plans.goalTasks.title')}
        </span>
        {chips.length > 0 ? (
          <ul aria-labelledby="goal-tasks" className="contents">
            {chips.map((chip) => (
              <li
                key={chip.key}
                className={cn(
                  'flex min-h-11 max-w-full animate-in fade-in-0 zoom-in-95 items-center gap-2 rounded-[14px] ps-3.5',
                  chip.swatch ? SWATCH_SOFT[chip.swatch] : 'bg-background',
                )}
              >
                <Check aria-hidden="true" className="size-4 shrink-0" />
                <span className="min-w-0 break-words">{chip.title}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11 rounded-[14px]"
                  aria-label={t('plans.goalTasks.remove', {
                    title: chip.title,
                  })}
                  onClick={() => {
                    chip.remove()
                    addButton.current?.focus()
                  }}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          ref={addButton}
          aria-expanded={open}
          className="min-h-11 text-primary"
          onClick={() => {
            setOpen(!open)
            if (!open) {
              // The field is out of reach until the fold opens.
              requestAnimationFrame(() => field.current?.focus())
            }
          }}
        >
          {open ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
          {t(open ? 'common.close' : 'plans.goalTasks.open')}
        </Button>
      </div>
      <Collapse open={open}>
        <div className="mt-3 flex max-w-2xl flex-col gap-2 rounded-[18px] bg-background p-3">
          <div className="flex gap-2">
            <Input
              ref={field}
              aria-label={t('plans.goalTasks.field')}
              placeholder={t('plans.goalTasks.placeholder')}
              autoComplete="off"
              maxLength={TITLE_MAX_LENGTH}
              className="h-11 bg-card"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                // Enter adds the task; it never submits the whole plan.
                if (event.key === 'Enter') {
                  event.preventDefault()
                  addNew()
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={!needle}
              onClick={addNew}
            >
              {t('plans.goalTasks.add')}
            </Button>
          </div>
          {found.length > 0 ? (
            <ul
              aria-label={t('plans.goalTasks.found')}
              className="m-0 flex max-h-60 list-none flex-col overflow-y-auto p-0"
            >
              {found.map((task) => {
                const area = areaOf(task)
                return (
                  <li key={task.id}>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-auto min-h-11 w-full justify-start gap-3 text-start font-normal whitespace-normal"
                      aria-label={t('plans.goalTasks.pick', {
                        title: task.title,
                      })}
                      onClick={() => pick(task)}
                    >
                      {area ? <Dot swatch={area.swatch} /> : null}
                      <span className="flex-1">{task.title}</span>
                      <span className="text-sm text-muted-foreground">
                        {area?.name}
                      </span>
                    </Button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-3 py-1 text-sm text-muted-foreground">
              {t('plans.goalTasks.newHint')}
            </p>
          )}
        </div>
      </Collapse>
    </div>
  )
}
