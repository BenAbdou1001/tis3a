import { t } from '@/shared/i18n/t'
import { duration, weekdayName } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import type { RecapDay } from '../types'

interface DayLineProps {
  days: readonly RecapDay[]
  /** The day in view. */
  active: number
  /** The film: a day fills once it has passed. Else every day is a button. */
  onPick?: (index: number) => void
}

/** The days of the week on a line; a full dot is a day with work. */
export function DayLine({ days, active, onPick }: DayLineProps) {
  return (
    <ol className="relative m-0 flex w-full list-none p-0 max-[22.5rem]:-mx-4 max-[22.5rem]:w-auto max-[22.5rem]:self-stretch">
      <span
        aria-hidden="true"
        className="absolute top-[21px] h-0.5 bg-foreground/15"
        style={{ insetInline: `${50 / days.length}%` }}
      />
      {days.map((day, index) => {
        const isActive = index === active
        const full = day.minutes > 0 && (onPick || index < active)
        const content = (
          <>
            <span
              data-film-day={onPick ? undefined : index}
              className={cn(
                'size-3.5 rounded-full border-2 transition-colors duration-(--motion-large)',
                onPick && isActive
                  ? 'border-primary bg-primary'
                  : full
                    ? 'border-foreground bg-foreground'
                    : 'border-foreground/40 bg-background',
              )}
            />
            {weekdayName(day.date)}
          </>
        )
        const className = cn(
          'relative flex min-h-14 w-full flex-col items-center gap-2 pt-[15px] text-xs whitespace-nowrap transition-opacity max-[22.5rem]:text-[11px]',
          !onPick && 'sm:text-[13px]',
          isActive ? 'font-medium' : 'opacity-65',
        )
        return (
          <li key={day.date} className="min-w-0 flex-1">
            {onPick ? (
              <button
                type="button"
                aria-pressed={isActive}
                aria-label={t('wrapup.day.label', {
                  day: weekdayName(day.date),
                  length: day.minutes
                    ? duration(day.minutes)
                    : t('wrapup.day.none'),
                })}
                onClick={() => onPick(index)}
                className={cn(
                  className,
                  'rounded-xl outline-none hover:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50',
                )}
              >
                {content}
              </button>
            ) : (
              <span className={className}>{content}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
