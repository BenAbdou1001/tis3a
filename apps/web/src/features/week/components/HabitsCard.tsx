import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { useWeekHabits } from '../api/queries'
import { HabitDay } from '@/shared/components/common/HabitDay'

/** "العادات": each habit's seven days of this week as compact dots, with a one-line key. */
export function HabitsCard() {
  const habits = useWeekHabits()
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:p-6">
      <h2 className="text-base font-medium">{t('week.habits.title')}</h2>
      {habits.error ? (
        <div role="alert" className="flex flex-col items-start gap-2">
          <p className="text-sm">{errorMessage(habits.error)}</p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void habits.refetch()}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : !habits.data ? (
        <output
          aria-busy="true"
          aria-label={t('common.pending')}
          className="flex flex-col gap-2"
        >
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </output>
      ) : habits.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('week.habits.empty')}
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {habits.data.map((habit) => (
              <li
                key={habit.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <Dot swatch={habit.swatch} />
                  <span className="truncate">{habit.name}</span>
                </span>
                <ul aria-label={habit.name} className="flex gap-1">
                  {habit.days.map((day) => (
                    <HabitDay
                      key={day.date}
                      date={day.date}
                      state={day.state}
                      swatch={habit.swatch}
                    />
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            {t('week.habits.key')}
          </p>
        </>
      )}
    </section>
  )
}
