import { useState } from 'react'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { useSaveTarget } from '../api/mutations'

interface TargetChoiceProps {
  /** The weekly target in minutes. */
  value: number
}

/** After a light week: fewer hours for the next ones, or the same. The setting itself changes, as in Settings. */
export function TargetChoice({ value }: TargetChoiceProps) {
  const save = useSaveTarget()
  // The offers stay as they were once one is taken.
  const [offers] = useState(() => [
    ...new Set([
      Math.max(60, Math.round((value * 0.4) / 60) * 60),
      Math.max(60, Math.round((value * 0.65) / 60) * 60),
      value,
    ]),
  ])
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p id="target-choice" className="text-muted-foreground">
        {t('plans.target.question')}
      </p>
      <ToggleGroup
        type="single"
        spacing={2}
        aria-labelledby="target-choice"
        value={String(value)}
        onValueChange={(next) => {
          if (next) {
            save.mutate(Number(next))
          }
        }}
      >
        {offers.map((minutes) => (
          <ToggleGroupItem
            key={minutes}
            value={String(minutes)}
            className="h-11 rounded-full! border px-4 text-base data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-foreground"
          >
            {duration(minutes)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
