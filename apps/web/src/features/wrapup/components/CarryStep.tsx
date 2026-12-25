import { Checkbox } from '@/shared/components/ui/checkbox'
import { t } from '@/shared/i18n/t'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { CarryTask } from '../types'

interface CarryStepProps {
  tasks: readonly CarryTask[]
  dropped: readonly string[]
  onDropped: (dropped: string[]) => void
  /** The last send failed here: the list has been refreshed. */
  failed: boolean
}

/** The tasks still open, all ticked: an unticked one leaves the week and stays in its area. */
export function CarryStep({
  tasks,
  dropped,
  onDropped,
  failed,
}: CarryStepProps) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="mb-2 text-xl leading-relaxed font-medium">
        {t('wrapup.carry.title')}
      </h2>
      {failed ? (
        <p role="alert" className="text-destructive">
          {t('errors.reviews.carryInvalid')}
        </p>
      ) : null}
      <ul
        data-guide="tasks"
        className="m-0 flex list-none flex-col gap-2.5 p-0"
      >
        {tasks.map(({ id, title, area }) => {
          const kept = !dropped.includes(id)
          return (
            <li key={id}>
              <label
                className={cn(
                  'flex min-h-16 cursor-pointer items-center gap-3.5 rounded-[18px] px-4 py-2.5 transition-colors sm:px-5',
                  kept ? SWATCH_SOFT[area.swatch] : 'bg-background',
                )}
              >
                <Checkbox
                  className="size-6 rounded-lg bg-card"
                  checked={kept}
                  onCheckedChange={(checked) =>
                    onDropped(
                      checked === true
                        ? dropped.filter((other) => other !== id)
                        : [...dropped, id],
                    )
                  }
                  aria-label={t('wrapup.carry.task', { title })}
                />
                <span
                  className={cn(
                    'min-w-0 flex-1 break-words',
                    !kept && 'text-muted-foreground',
                  )}
                >
                  {title}
                </span>
                <span className="shrink-0 text-sm text-muted-foreground max-sm:hidden">
                  {kept ? area.name : t('wrapup.carry.leaves')}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
