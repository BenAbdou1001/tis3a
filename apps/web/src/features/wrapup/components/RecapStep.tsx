import type { Verdict } from '@tis3a/contracts'
import { Dot } from '@/shared/components/common/Dot'
import { Segmented } from '@/shared/components/common/Segmented'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { SWATCH_BG } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { isMismatch } from '../lib/mismatch'
import type { Recap } from '../types'
import { StepCard } from './StepCard'

interface RecapStepProps {
  recap: Recap
  verdict: Verdict | null
  onVerdictChange: (verdict: Verdict) => void
  /** Next was pressed without a verdict. */
  verdictMissing: boolean
}

/** Hours against the plan, the priority gap, then the goal and its verdict. */
export function RecapStep({
  recap,
  verdict,
  onVerdictChange,
  verdictMissing,
}: RecapStepProps) {
  const mismatch = isMismatch(verdict, recap.goal)
  return (
    <>
      <StepCard title={t('wrapup.recap.hours')}>
        {recap.areas.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('wrapup.recap.noAreas')}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {recap.areas.map((area) => (
              <li key={area.id} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-sm">
                  <Dot swatch={area.swatch} />
                  <span className="min-w-0 flex-1 truncate">{area.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {t('wrapup.recap.hoursOf', {
                      done: duration(area.loggedMinutes),
                      planned: duration(area.plannedMinutes),
                    })}
                  </span>
                </div>
                <span
                  aria-hidden="true"
                  className="block h-1.5 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className={cn(
                      'block h-full rounded-full',
                      SWATCH_BG[area.swatch],
                    )}
                    style={{
                      inlineSize: `${area.plannedMinutes > 0 ? Math.min(100, (area.loggedMinutes / area.plannedMinutes) * 100) : 0}%`,
                    }}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
      </StepCard>

      {recap.areas.length > 0 ? (
        <StepCard
          title={t('wrapup.recap.gap')}
          hint={t('wrapup.recap.gapHint')}
        >
          <ul className="flex flex-col gap-2">
            {recap.areas.map((area) => (
              <li
                key={area.id}
                className={cn(
                  'flex flex-wrap items-center gap-x-2 text-sm',
                  area.actualPct === area.plannedPct && 'text-muted-foreground',
                )}
              >
                <Dot swatch={area.swatch} />
                <span className="font-medium">{area.name}</span>
                <span className="tabular-nums">
                  {t('wrapup.recap.gapRow', {
                    planned: area.plannedPct,
                    actual: area.actualPct,
                  })}
                </span>
              </li>
            ))}
          </ul>
        </StepCard>
      ) : null}

      <StepCard title={t('wrapup.recap.goal')}>
        <p className="text-base">{recap.goal.text}</p>
        {recap.goal.total > 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('wrapup.recap.goalTasks', {
              done: recap.goal.done,
              total: recap.goal.total,
            })}
          </p>
        ) : null}
        <div className="flex flex-col gap-2">
          {/* The group below carries the same question as its name. */}
          <p aria-hidden="true" className="text-sm text-muted-foreground">
            {t('wrapup.recap.verdict')}
          </p>
          <Segmented<Verdict | ''>
            label={t('wrapup.recap.verdict')}
            value={verdict ?? ''}
            onValueChange={(next) => {
              if (next) {
                onVerdictChange(next)
              }
            }}
            options={[
              { value: 'achieved', label: t('wrapup.recap.achieved') },
              { value: 'partly', label: t('wrapup.recap.partly') },
              { value: 'not', label: t('wrapup.recap.not') },
            ]}
          />
          {verdictMissing && !verdict ? (
            <p role="alert" className="text-sm text-destructive">
              {t('wrapup.recap.verdictRequired')}
            </p>
          ) : null}
          {mismatch ? (
            <output className="block rounded-lg bg-warning/10 px-3 py-2.5 text-sm">
              {verdict === 'achieved'
                ? t('wrapup.recap.mismatchOpen')
                : t('wrapup.recap.mismatchDone')}
            </output>
          ) : null}
        </div>
      </StepCard>
    </>
  )
}
