import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
} from 'lucide-react'
import { Dot } from '@/shared/components/common/Dot'
import { NineRing } from '@/shared/components/common/NineRing'
import { Badge } from '@/shared/components/ui/badge'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { WeekArea, WeekTask } from '../types'
import { TaskRow } from './TaskRow'

interface AreaBlockProps {
  area: WeekArea
  /** Absent without a plan, or for a week that cannot be rebalanced. */
  onRebalance?: () => void
  onEdit: () => void
  onAddTask: () => void
  onEditTask: (task: WeekTask) => void
  onToggleTask: (task: WeekTask, done: boolean) => void
}

const Fold = ({ open }: { open: boolean }) =>
  open ? (
    <ChevronDown
      aria-hidden="true"
      className="size-4 shrink-0 text-muted-foreground"
    />
  ) : (
    <ChevronRight
      aria-hidden="true"
      className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
    />
  )

/** An area of the plan: points, hours done of planned (the strongest figure), its tasks; not-this-week tasks folded. */
export function AreaBlock({
  area,
  onRebalance,
  onEdit,
  onAddTask,
  onEditTask,
  onToggleTask,
}: AreaBlockProps) {
  const [open, setOpen] = useState(area.expanded)
  const [showOther, setShowOther] = useState(false)
  const planned = area.tasks.filter((task) => task.thisWeek || task.done)
  const other = area.tasks.filter((task) => !task.thisWeek && !task.done)
  const share =
    area.plannedMinutes > 0
      ? Math.min(1, area.loggedMinutes / area.plannedMinutes)
      : 0
  const row = (task: WeekTask) => (
    <TaskRow
      key={task.id}
      task={task}
      onToggle={(done) => onToggleTask(task, done)}
      onEdit={() => onEditTask(task)}
    />
  )
  return (
    <li className="flex flex-col gap-2 border-t py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="-ms-2 flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 text-start hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Fold open={open} />
          <Dot swatch={area.swatch} />
          <span className="truncate text-base font-medium">{area.name}</span>
          {open ? null : (
            <span className="text-sm text-muted-foreground">
              {t('week.plan.tasks', { count: planned.length })}
            </span>
          )}
        </button>
        {area.points > 0 ? (
          <>
            <NineRing value={area.points} className="size-6" />
            <span className="text-base font-medium">
              {t('week.plan.hoursOf', {
                done: duration(area.loggedMinutes),
                planned: duration(area.plannedMinutes),
              })}
            </span>
          </>
        ) : (
          <Badge variant="outline" className="border-warning">
            {t('week.plan.badges.parked')}
          </Badge>
        )}
        {onRebalance ? (
          <Button variant="ghost" className="min-h-11" onClick={onRebalance}>
            <RotateCcw aria-hidden="true" />
            {t('week.plan.rebalance')}
          </Button>
        ) : null}
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={onEdit}
          aria-label={t('week.plan.editArea', { area: area.name })}
        >
          <Pencil aria-hidden="true" />
          {t('week.plan.edit')}
        </Button>
      </div>
      {area.plannedMinutes > 0 ? (
        <span
          aria-hidden="true"
          className="block h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <span
            className={cn('block h-full rounded-full', SWATCH_BG[area.swatch])}
            style={{ inlineSize: `${share * 100}%` }}
          />
        </span>
      ) : null}
      {open ? (
        <>
          {planned.length > 0 ? (
            <ul className="flex flex-col">{planned.map(row)}</ul>
          ) : null}
          {other.length > 0 ? (
            <>
              <button
                type="button"
                aria-expanded={showOther}
                onClick={() => setShowOther((value) => !value)}
                className="flex min-h-11 items-center gap-1.5 self-start rounded-lg px-2 text-xs text-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Fold open={showOther} />
                {t('week.plan.notThisWeek', { count: other.length })}
              </button>
              {showOther ? (
                <ul className="flex flex-col">{other.map(row)}</ul>
              ) : null}
            </>
          ) : null}
          <Button
            variant="ghost"
            className="min-h-11 self-start"
            onClick={onAddTask}
            aria-label={t('week.plan.addTaskTo', { area: area.name })}
          >
            <Plus aria-hidden="true" />
            {t('week.plan.addTask')}
          </Button>
        </>
      ) : null}
    </li>
  )
}
