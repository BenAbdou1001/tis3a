import { useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Dot } from '@/shared/components/common/Dot'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { TextField } from '@/shared/components/common/TextField'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { t } from '@/shared/i18n/t'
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

/** Picked goal tasks as chips, then a searchable list of open tasks grouped by area, then a new-task input. */
export function GoalTasksPicker({
  areas,
  tasks,
  pickedIds,
  newTitles,
  onPickedChange,
  onNewChange,
}: GoalTasksPickerProps) {
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  // A removed chip or a picked task unmounts its button: focus moves to a field that stays.
  const searchRef = useRef<HTMLInputElement>(null)
  const newRef = useRef<HTMLInputElement>(null)
  const swatchOf = (areaId: string) =>
    areas.find((area) => area.id === areaId)?.swatch
  const picked = pickedIds.flatMap(
    (id) => tasks.find((task) => task.id === id) ?? [],
  )
  const needle = query.trim().toLowerCase()
  const groups = areas
    .map((area) => ({
      area,
      tasks: tasks.filter(
        (task) =>
          task.areaId === area.id &&
          !pickedIds.includes(task.id) &&
          task.title.toLowerCase().includes(needle),
      ),
    }))
    .filter((group) => group.tasks.length > 0)
  const addNew = () => {
    const title = draft.trim()
    if (title && !newTitles.includes(title)) {
      onNewChange([...newTitles, title])
    }
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-3">
      {picked.length + newTitles.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {picked.map((task) => {
            const swatch = swatchOf(task.areaId)
            return (
              <li
                key={task.id}
                className="flex items-center gap-2 rounded-full border bg-background ps-3 text-sm"
              >
                {swatch ? <Dot swatch={swatch} /> : null}
                {task.title}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11 rounded-full"
                  aria-label={t('plans.goalTasks.remove', {
                    title: task.title,
                  })}
                  onClick={() => {
                    onPickedChange(pickedIds.filter((id) => id !== task.id))
                    newRef.current?.focus()
                  }}
                >
                  <X aria-hidden="true" />
                </Button>
              </li>
            )
          })}
          {newTitles.map((title) => (
            <li
              key={title}
              className="flex items-center gap-2 rounded-full border bg-background ps-3 text-sm"
            >
              <Badge variant="secondary">{t('plans.goalTasks.newBadge')}</Badge>
              {title}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-11 rounded-full"
                aria-label={t('plans.goalTasks.remove', { title })}
                onClick={() => {
                  onNewChange(newTitles.filter((entry) => entry !== title))
                  newRef.current?.focus()
                }}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}

      {tasks.length === 0 ? (
        <EmptyState
          title={t('plans.goalTasks.emptyTitle')}
          description={t('plans.goalTasks.emptyDescription')}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <TextField
            ref={searchRef}
            type="search"
            label={t('plans.goalTasks.search')}
            placeholder={t('plans.goalTasks.searchPlaceholder')}
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {groups.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t('plans.goalTasks.noMatch')}
            </p>
          ) : (
            <div className="flex max-h-64 flex-col gap-3 overflow-y-auto rounded-lg border p-2">
              {groups.map(({ area, tasks: areaTasks }) => (
                <div key={area.id}>
                  <p className="flex items-center gap-2 px-2 py-1 text-xs font-medium text-muted-foreground">
                    <Dot swatch={area.swatch} />
                    {area.name}
                  </p>
                  <ul aria-label={area.name}>
                    {areaTasks.map((task) => (
                      <li key={task.id}>
                        <Button
                          type="button"
                          variant="ghost"
                          className="h-auto min-h-11 w-full justify-start font-normal whitespace-normal text-start"
                          aria-label={t('plans.goalTasks.pick', {
                            title: task.title,
                          })}
                          onClick={() => {
                            onPickedChange([...pickedIds, task.id])
                            searchRef.current?.focus()
                          }}
                        >
                          <Plus aria-hidden="true" />
                          {task.title}
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <Input
          ref={newRef}
          aria-label={t('plans.goalTasks.newLabel')}
          placeholder={t('plans.goalTasks.newPlaceholder')}
          autoComplete="off"
          maxLength={TITLE_MAX_LENGTH}
          className="h-11"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter adds the chip; it never submits the whole plan.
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
          disabled={!draft.trim()}
          onClick={addNew}
        >
          <Plus aria-hidden="true" />
          {t('plans.goalTasks.add')}
        </Button>
      </div>
    </div>
  )
}
