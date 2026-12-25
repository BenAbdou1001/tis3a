import type { Verdict } from '@tis3a/contracts'
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/components/ui/toggle-group'
import { t } from '@/shared/i18n/t'
import { isMismatch } from '../lib/mismatch'
import type { Recap } from '../types'

const VERDICTS = ['achieved', 'partly', 'not'] as const

interface GoalStepProps {
  goal: Recap['goal']
  verdict: Verdict | null
  onVerdict: (verdict: Verdict) => void
}

/** The goal of the week and the user's own answer to it. */
export function GoalStep({ goal, verdict, onVerdict }: GoalStepProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-muted-foreground">{t('wrapup.goal.title')}</h2>
      <p className="text-2xl leading-relaxed font-medium text-balance break-words">
        {goal.text}
      </p>
      {goal.total ? (
        <p className="text-muted-foreground">
          {t('wrapup.goal.tasks', { done: goal.done, total: goal.total })}
        </p>
      ) : null}
      <ToggleGroup
        type="single"
        spacing={3}
        data-guide="verdict"
        aria-label={t('wrapup.goal.question')}
        value={verdict ?? ''}
        onValueChange={(next) => {
          const chosen = VERDICTS.find((value) => value === next)
          if (chosen) {
            onVerdict(chosen)
          }
        }}
        className="mt-5 grid w-full grid-cols-1 sm:grid-cols-3"
      >
        {VERDICTS.map((value) => (
          <ToggleGroupItem
            key={value}
            value={value}
            className="h-auto min-h-14 rounded-[18px]! border px-3 text-base whitespace-normal data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-foreground sm:min-h-18"
          >
            {t(`wrapup.goal.${value}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p aria-live="polite" className="mt-2 min-h-7">
        {verdict ? (
          <span key={verdict} className="inline-block animate-in fade-in-0">
            {isMismatch(verdict, goal)
              ? t(
                  verdict === 'achieved'
                    ? 'wrapup.goal.mismatchOpen'
                    : 'wrapup.goal.mismatchDone',
                )
              : t(`wrapup.goal.replies.${verdict}`)}
          </span>
        ) : null}
      </p>
    </div>
  )
}
