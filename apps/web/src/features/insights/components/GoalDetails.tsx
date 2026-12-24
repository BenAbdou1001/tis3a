import type { InsightsGoalDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { dayRange } from '@/shared/lib/date'
import { addDays } from '@/shared/lib/week'
import { DetailRows } from './DetailRows'
import { TaskTicks } from './TaskTicks'

interface GoalDetailsProps {
  /** The achieved goal on the card first, then the other weeks. */
  goals: InsightsGoalDto[]
}

/** The tasks behind the achieved goal, and what became of the goals of other weeks. */
export function GoalDetails({ goals }: GoalDetailsProps) {
  const [achieved, ...others] = goals
  return (
    <>
      {achieved && achieved.tasks.length > 0 ? (
        <TaskTicks tasks={achieved.tasks} />
      ) : (
        <p className="mt-2 text-muted-foreground">
          {t('insights.goal.noTasks')}
        </p>
      )}
      {others.length > 0 ? (
        <>
          <h3 className="mt-7.5 text-lg font-medium">
            {t('insights.goal.others')}
          </h3>
          <DetailRows
            layout="goal"
            rows={others.map((goal) => ({
              key: goal.weekStart,
              cells: [
                <span key="goal" className="font-medium" title={goal.goalText}>
                  {goal.goalText}
                </span>,
                t(`insights.goal.verdicts.${goal.verdict}`),
                dayRange(goal.weekStart, addDays(goal.weekStart, 6)),
              ],
            }))}
          />
        </>
      ) : null}
    </>
  )
}
