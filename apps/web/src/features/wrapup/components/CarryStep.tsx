import { Dot } from '@/shared/components/common/Dot'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import type { CarryGroup } from '../types'
import { StepCard } from './StepCard'

interface CarryStepProps {
  groups: CarryGroup[]
  dropped: readonly string[]
  onCarryChange: (taskId: string, carried: boolean) => void
  /** The last send failed here: the list has been refreshed. */
  failed: boolean
}

/** This week's open tasks by area, all ticked: unticked ones leave the week and stay in their area. */
export function CarryStep({
  groups,
  dropped,
  onCarryChange,
  failed,
}: CarryStepProps) {
  return (
    <StepCard title={t('wrapup.carry.title')} hint={t('wrapup.carry.hint')}>
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t('errors.reviews.carryInvalid')}
        </p>
      ) : null}
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('wrapup.carry.empty')}
        </p>
      ) : (
        groups.map((group) => (
          <div key={group.areaId} className="flex flex-col gap-1">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <Dot swatch={group.swatch} />
              {group.name}
            </h3>
            <ul className="flex flex-col">
              {group.tasks.map((task) => {
                const carried = !dropped.includes(task.id)
                return (
                  <li key={task.id} className="flex min-h-11 items-center">
                    <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3">
                      <Checkbox
                        className="size-5"
                        checked={carried}
                        onCheckedChange={(checked) =>
                          onCarryChange(task.id, checked === true)
                        }
                        aria-label={t('wrapup.carry.task', {
                          title: task.title,
                        })}
                      />
                      <span
                        className={cn(
                          'text-sm',
                          !carried && 'text-muted-foreground line-through',
                        )}
                      >
                        {task.title}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        ))
      )}
    </StepCard>
  )
}
