import { Badge } from '@/shared/components/ui/badge'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import type { WeekTask } from '../types'

interface TaskRowProps {
  task: WeekTask
  onToggle: (done: boolean) => void
  onEdit: () => void
}

/** One circle = done, everywhere; badges follow the derived state (done → parked → in progress). */
export function TaskRow({ task, onToggle, onEdit }: TaskRowProps) {
  return (
    <li className="flex min-h-11 items-center gap-1">
      <span className="flex size-11 shrink-0 items-center justify-center">
        {/* The pseudo-element widens the hit area to 44 px around the 20 px circle. */}
        <Checkbox
          className="relative size-5 rounded-full after:absolute after:-inset-3 after:content-['']"
          checked={task.done}
          onCheckedChange={(checked) => onToggle(checked === true)}
          aria-label={t('week.plan.markDone', { title: task.title })}
        />
      </span>
      <button
        type="button"
        onClick={onEdit}
        className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg px-2 text-start hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          className={cn(
            'min-w-0 text-sm',
            task.done && 'text-muted-foreground line-through',
          )}
        >
          {task.title}
        </span>
        {task.isGoal ? (
          <Badge className="bg-accent text-accent-foreground">
            {t('week.plan.badges.goal')}
          </Badge>
        ) : null}
        {task.state === 'in_progress' ? (
          <Badge variant="outline">{t('week.plan.badges.inProgress')}</Badge>
        ) : null}
        {task.state === 'parked' ? (
          <Badge variant="outline" className="border-warning">
            {t('week.plan.badges.parked')}
          </Badge>
        ) : null}
      </button>
    </li>
  )
}
