import { Link } from '@tanstack/react-router'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { hmIn, weekdayName } from '@/shared/lib/date'
import type { WeekArea, WeekPlan, WeekTask } from '../types'
import { AreaBlock } from './AreaBlock'

interface WeeklyPlanProps {
  plan: WeekPlan | null
  /** This week without a plan: offers to plan it. */
  canPlan?: boolean
  areas: WeekArea[]
  /** Only for the current week with a plan. */
  onRebalance?: () => void
  onEditArea: (area: WeekArea) => void
  onAddTask: (area: WeekArea) => void
  onEditTask: (task: WeekTask) => void
  onToggleTask: (task: WeekTask, done: boolean) => void
}

/** "خطة الأسبوع": the goal and its tasks, then the areas with their tasks, then this week's rebalances on one line. */
export function WeeklyPlan({
  plan,
  canPlan = false,
  areas,
  onRebalance,
  onEditArea,
  onAddTask,
  onEditTask,
  onToggleTask,
}: WeeklyPlanProps) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="text-base font-medium">{t('week.plan.title')}</h2>
      {plan ? (
        <div className="flex flex-col gap-1.5 rounded-xl bg-background p-4">
          <p className="text-base font-medium">{plan.goal}</p>
          <p className="text-sm text-muted-foreground">
            {t('week.plan.goal', {
              count: plan.goalTotal,
              done: plan.goalDone,
            })}
          </p>
          {plan.goalAreas.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              {t('week.plan.goalAreas')}{' '}
              {plan.goalAreas.map((name, index) => (
                <span key={name}>
                  {index > 0 ? t('common.listSeparator') : null}
                  <bdi>{name}</bdi>
                </span>
              ))}
            </p>
          ) : null}
        </div>
      ) : (
        <EmptyState
          title={t('week.plan.noPlanTitle')}
          description={t('week.plan.noPlanDescription')}
          action={
            canPlan ? (
              <Button asChild className="min-h-11">
                <Link to="/plan">{t('today.focus.plan')}</Link>
              </Button>
            ) : undefined
          }
        />
      )}
      {areas.length > 0 ? (
        <ul className="flex flex-col">
          {areas.map((area) => (
            <AreaBlock
              key={area.id}
              area={area}
              onRebalance={onRebalance}
              onEdit={() => onEditArea(area)}
              onAddTask={() => onAddTask(area)}
              onEditTask={onEditTask}
              onToggleTask={onToggleTask}
            />
          ))}
        </ul>
      ) : null}
      {plan && plan.rebalances.length > 0 ? (
        <p className="border-t pt-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {t('week.plan.history')}
          </span>
          {plan.rebalances.map((entry) => (
            <span key={entry.appliedAt}>
              {' · '}
              {weekdayName(entry.effectiveDate)}{' '}
              {/* shortcut: the device's zone, not the user's saved one; they differ only when travelling. */}
              <span className="font-num">
                {hmIn(undefined, entry.appliedAt)}
              </span>{' '}
              {entry.changes.map((change, index) => (
                <span key={change.areaId}>
                  {index > 0 ? t('common.listSeparator') : null}
                  {/* A user-typed name: isolated so a Latin name or digits cannot reorder the points. */}
                  <bdi>{change.name}</bdi>{' '}
                  {t('week.plan.change', {
                    before: change.before,
                    after: change.after,
                  })}
                </span>
              ))}
            </span>
          ))}
        </p>
      ) : null}
    </section>
  )
}
