import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import type { WrapUpStep } from '../types'

interface StepIndicatorProps {
  steps: readonly WrapUpStep[]
  current: WrapUpStep
}

/** ملخّص · ترحيل · الأسبوع القادم: where the user is. Not a control; Back and Next move between steps. */
export function StepIndicator({ steps, current }: StepIndicatorProps) {
  const at = steps.indexOf(current)
  return (
    <ol
      aria-label={t('wrapup.steps.label')}
      className="flex gap-1 rounded-full bg-muted p-1"
    >
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={step === current ? 'step' : undefined}
          className={cn(
            // One line from 320 px: the smaller size until there is room.
            'flex min-h-9 flex-1 items-center justify-center rounded-full px-2 text-center text-xs whitespace-nowrap sm:text-sm',
            step === current
              ? 'bg-background font-medium text-foreground shadow-sm'
              : index < at
                ? 'text-foreground'
                : 'text-muted-foreground',
          )}
        >
          {t(`wrapup.steps.${step}`)}
        </li>
      ))}
    </ol>
  )
}
