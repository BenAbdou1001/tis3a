import { Dot } from '@/shared/components/common/Dot'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { t } from '@/shared/i18n/t'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { PlanArea, PlanTask } from '../types'
import { PlanSection } from './PlanSection'

interface PlanLeftoversProps {
  areas: readonly PlanArea[]
  tasks: readonly PlanTask[]
  leftOut: readonly string[]
  onChange: (leftOut: string[]) => void
}

/** The tasks still open from the week before, all kept: an unticked one leaves the week and stays in its area. */
export function PlanLeftovers({
  areas,
  tasks,
  leftOut,
  onChange,
}: PlanLeftoversProps) {
  return (
    <PlanSection
      title={t('plans.leftovers.title')}
      hint={t('plans.leftovers.hint')}
    >
      <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 md:grid-cols-2">
        {tasks.map((task) => {
          const area = areas.find(({ id }) => id === task.areaId)
          const kept = !leftOut.includes(task.id)
          return (
            <li key={task.id}>
              <label
                className={cn(
                  'flex h-full min-h-16 cursor-pointer items-center gap-3.5 rounded-[18px] px-4 py-2.5 transition-colors',
                  kept && area ? SWATCH_SOFT[area.swatch] : 'bg-background',
                )}
              >
                <Checkbox
                  className="size-6 rounded-lg bg-card"
                  checked={kept}
                  onCheckedChange={(checked) =>
                    onChange(
                      checked === true
                        ? leftOut.filter((id) => id !== task.id)
                        : [...leftOut, task.id],
                    )
                  }
                  aria-label={t('plans.leftovers.task', { title: task.title })}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="break-words">{task.title}</span>
                  {area ? (
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Dot swatch={area.swatch} className="size-2" />
                      {area.name}
                    </span>
                  ) : null}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </PlanSection>
  )
}
