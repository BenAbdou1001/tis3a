import type { InsightsHabitDto } from '@tis3a/contracts'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { CardSkeleton } from '@/shared/components/common/CardSkeleton'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/components/ui/tabs'
import { useReplay } from '@/shared/hooks/use-replay'
import { errorMessage, t } from '@/shared/i18n/t'
import { SWATCH_PAGE } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import { useHabitsList } from '../api/queries'
import type { Habit } from '../types'
import { HabitEditorDialog } from './HabitEditorDialog'
import { HabitStreak } from './HabitStreak'

interface HabitStreaksProps {
  /** The days the maps show. */
  range: { from: string; to: string }
  /** Days on record, done and late in that range; absent while they load. */
  records: InsightsHabitDto[] | undefined
}

/** The habits as tabs: one at a time, its streak and its days over the chosen period. */
export function HabitStreaks({ range, records }: HabitStreaksProps) {
  const habits = useHabitsList()
  const [chosen, setChosen] = useState<string | null>(null)
  // `null` creates a habit.
  const [editing, setEditing] = useState<{ habitId?: string } | null>(null)
  const page = useReplay<HTMLDivElement>(
    chosen,
    habits.data?.findIndex(({ id }) => id === chosen),
  )
  const editor = editing ? (
    <HabitEditorDialog {...editing} onClose={() => setEditing(null)} />
  ) : null
  if (!habits.data) {
    return habits.error ? (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-[24px] bg-card p-5 lg:p-7"
      >
        <p>
          {t('habits.streaks.failed')} {errorMessage(habits.error)}
        </p>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => void habits.refetch()}
        >
          {t('common.retry')}
        </Button>
      </div>
    ) : (
      <output aria-busy="true" aria-label={t('common.pending')}>
        <span className="flex gap-6 px-4 py-4">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-24" />
        </span>
        <CardSkeleton
          rows={4}
          className="rounded-[28px] border-0 lg:px-12 lg:py-11"
        />
      </output>
    )
  }
  const habit = habits.data.find(({ id }) => id === chosen) ?? habits.data[0]
  if (!habit) {
    return (
      <section
        aria-label={t('habits.streaks.label')}
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[24px] bg-card px-5 py-5 lg:px-8"
      >
        <p className="text-[17px] text-muted-foreground">
          {t('habits.streaks.none')}
        </p>
        <Button
          variant="ghost"
          className="min-h-11 rounded-full px-3 text-base text-primary max-lg:-ms-3"
          onClick={() => setEditing({})}
        >
          <Plus aria-hidden="true" />
          {t('habits.streaks.add')}
        </Button>
        {editor}
      </section>
    )
  }
  return (
    <section aria-label={t('habits.streaks.label')} className="min-w-0">
      <Tabs value={habit.id} onValueChange={setChosen} className="gap-0">
        <div className="-me-4 flex items-center overflow-x-auto pe-4 [scrollbar-width:none] lg:me-0 lg:pe-0">
          <TabsList
            aria-label={t('habits.streaks.label')}
            className="shrink-0 items-stretch justify-start gap-1 rounded-none bg-transparent p-0 group-data-[orientation=horizontal]/tabs:h-auto"
          >
            {habits.data.map((item) => (
              <HabitTab
                key={item.id}
                habit={item}
                isActive={item.id === habit.id}
              />
            ))}
          </TabsList>
          <Button
            variant="ghost"
            size="icon"
            className="ms-2 size-11 shrink-0 rounded-full bg-card"
            aria-label={t('habits.streaks.add')}
            onClick={() => setEditing({})}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
        <TabsContent
          ref={page}
          value={habit.id}
          className={cn(
            'rounded-[24px] px-5 pt-6.5 transition-colors duration-(--motion-move) pb-6 focus-visible:outline-2 focus-visible:outline-ring lg:rounded-[28px] lg:px-12 lg:py-11',
            SWATCH_PAGE[habit.swatch],
            // The first tab and its page share their corner.
            habit === habits.data[0] && 'rounded-ss-none lg:rounded-ss-none',
          )}
        >
          <HabitStreak
            habit={habit}
            range={range}
            record={records?.find(({ habitId }) => habitId === habit.id)}
            onEdit={() => setEditing({ habitId: habit.id })}
          />
        </TabsContent>
      </Tabs>
      {editor}
    </section>
  )
}

function HabitTab({ habit, isActive }: { habit: Habit; isActive: boolean }) {
  return (
    // The surface is on the inner box: the trigger's own open and dark styles would win over it.
    <TabsTrigger
      value={habit.id}
      className="h-auto flex-none rounded-t-[20px] rounded-b-none border-0 bg-transparent! p-0 text-foreground! group-data-[variant=default]/tabs-list:data-[state=active]:shadow-none after:hidden focus-visible:ring-inset"
    >
      <span
        className={cn(
          'flex flex-col items-start gap-0.5 rounded-t-[20px] px-4 py-3 transition-colors lg:px-4.5',
          isActive && SWATCH_PAGE[habit.swatch],
        )}
      >
        <span className="flex items-center gap-2 text-base">
          <Dot swatch={habit.swatch} />
          <span className="max-w-40 truncate">{habit.name}</span>
        </span>
        <span className="text-sm font-normal text-muted-foreground">
          {habit.streak.current > 0
            ? t('habits.streaks.days', { count: habit.streak.current })
            : '—'}
        </span>
      </span>
    </TabsTrigger>
  )
}
