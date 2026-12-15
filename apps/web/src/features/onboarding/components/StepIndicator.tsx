import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'

const TOTAL = 3

/** "2 من 3" with three bars; the list names the current step for screen readers. Step 1 (signing in) is already done. */
export function StepIndicator({ current }: { current: number }) {
  return (
    <div className="flex flex-col gap-2">
      <p aria-hidden="true" className="font-num text-xs text-muted-foreground">
        {t('onboarding.step', { current, total: TOTAL })}
      </p>
      <ol
        aria-label={t('onboarding.stepLabel', { current, total: TOTAL })}
        className="m-0 flex list-none gap-2 p-0"
      >
        {Array.from({ length: TOTAL }, (_, index) => index + 1).map((step) => (
          <li
            key={step}
            aria-current={step === current ? 'step' : undefined}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              step <= current ? 'bg-primary' : 'bg-muted',
            )}
          />
        ))}
      </ol>
    </div>
  )
}
