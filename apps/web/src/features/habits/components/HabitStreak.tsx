import type { InsightsHabitDto } from '@tis3a/contracts'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { hm } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { useHabitHistory } from '../api/queries'
import type { Habit } from '../types'
import { HabitMap } from './HabitMap'

interface HabitStreakProps {
  habit: Habit
  range: { from: string; to: string }
  record: InsightsHabitDto | undefined
  onEdit: () => void
}

/** More weeks than this put the map under the figures, over the full width. */
const WIDE_DAYS = 26 * 7

/** One habit: its running streak, its days over the period, and four figures. */
export function HabitStreak({
  habit,
  range,
  record,
  onEdit,
}: HabitStreakProps) {
  const history = useHabitHistory(habit.id)
  // The history holds the last 365 days: an older range has none.
  const days = history.data?.filter(
    ({ date }) => date >= range.from && date <= range.to,
  )
  if (!days && !history.error) {
    return (
      <output
        aria-busy="true"
        aria-label={t('common.pending')}
        className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-x-14"
      >
        <span className="flex flex-col gap-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </span>
        <Skeleton className="h-65 rounded-[20px]" />
      </output>
    )
  }
  const isWide = (days?.length ?? 0) > WIDE_DAYS
  const inDays = (count: number) => t('habits.streaks.days', { count })
  const facts = [
    { label: t('habits.streaks.best'), value: inDays(habit.streak.best) },
    {
      label: t('habits.streaks.done'),
      value: record
        ? t('habits.streaks.doneOf', {
            done: record.done,
            count: record.daysOnRecord,
          })
        : '—',
    },
    {
      label: t('habits.streaks.onTime'),
      value: record ? inDays(record.done - record.late) : '—',
    },
    {
      label: t('habits.streaks.late'),
      value: record ? inDays(record.late) : '—',
    },
  ]
  return (
    <div
      className={cn(
        'grid min-w-0 grid-cols-1 gap-y-6 lg:gap-x-14 lg:gap-y-9',
        isWide
          ? 'lg:grid-cols-[auto_auto] lg:justify-between'
          : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:grid-rows-[auto_1fr]',
      )}
    >
      <div>
        <p className="text-[30px] leading-normal font-semibold lg:text-[42px]">
          {t('habits.streaks.run', { count: habit.streak.current })}
        </p>
        {habit.slipping ? (
          <div role="note" className="flex flex-wrap items-center gap-x-3">
            <p>{t('habits.streaks.slipping', { time: hm(habit.start) })}</p>
            <Button
              variant="link"
              className="min-h-11 px-0 text-base"
              onClick={onEdit}
            >
              {t('habits.streaks.changeTime')}
            </Button>
          </div>
        ) : (
          <p>
            {t(
              habit.streak.restDayUsedThisWeek
                ? 'habits.streaks.restUsed'
                : 'habits.streaks.restAvailable',
            )}
          </p>
        )}
      </div>
      <div
        className={cn(
          'min-w-0',
          isWide
            ? 'lg:order-last lg:col-span-2'
            : 'lg:col-start-2 lg:row-span-2 lg:row-start-1',
        )}
      >
        {days ? (
          days.length > 0 ? (
            <HabitMap
              days={days}
              weekStart={habit.week[0]?.date ?? range.to}
              swatch={habit.swatch}
            />
          ) : null
        ) : (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p>
              {t('habits.streaks.failed')} {errorMessage(history.error)}
            </p>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={() => void history.refetch()}
            >
              {t('common.retry')}
            </Button>
          </div>
        )}
      </div>
      <dl
        className={cn(
          'grid grid-cols-2 gap-x-10 gap-y-4 self-start lg:gap-y-5.5',
          isWide && 'lg:grid-cols-4',
        )}
      >
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-lg font-medium lg:text-[19px]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
