import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import type { TodayArea, TodayPlan, TodaySession } from '../types'

interface WeekCardProps {
  plan: TodayPlan
  areas: TodayArea[]
  sessions: TodaySession[]
  goalTaskIds: string[]
}

/** "هذا الأسبوع": the goal, its tasks, the week's hours and what today added. */
export function WeekCard({
  plan,
  areas,
  sessions,
  goalTaskIds,
}: WeekCardProps) {
  const share =
    plan.targetMinutes > 0
      ? Math.min(1, plan.weekMinutes / plan.targetMinutes)
      : 0
  // An area archived today is gone from the active list; today's sessions still carry its name.
  const areaName = (id: string) =>
    areas.find((area) => area.id === id)?.name ??
    sessions.find((s) => s.areaId === id)?.areaName
  const goalToday = new Set(
    sessions.flatMap((s) =>
      s.taskId && goalTaskIds.includes(s.taskId) ? [s.taskId] : [],
    ),
  ).size
  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium">{t('today.week.title')}</h2>
        <Button asChild variant="ghost" className="min-h-11">
          <Link to="/week">
            {t('today.week.open')}
            <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
          </Link>
        </Button>
      </div>
      <p className="line-clamp-2 text-sm">{plan.goal}</p>
      <p className="text-sm text-muted-foreground">
        {t('today.week.goal', { count: plan.goalTotal, done: plan.goalDone })}
      </p>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">{t('today.week.hours')}</span>
          <span>
            {t('today.week.hoursOf', {
              done: duration(plan.weekMinutes),
              target: duration(plan.targetMinutes),
            })}
          </span>
        </div>
        <span
          aria-hidden="true"
          className="block h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <span
            className="block h-full rounded-full bg-primary"
            style={{ inlineSize: `${share * 100}%` }}
          />
        </span>
      </div>
      <p className="text-sm font-medium">
        {plan.todayMinutes > 0
          ? [
              t('today.week.today', { length: duration(plan.todayMinutes) }),
              ...plan.todayByArea.map((entry) =>
                `${areaName(entry.areaId) ?? ''} ${duration(entry.minutes)}`.trim(),
              ),
            ].join(' · ')
          : t('today.week.nothingToday')}
      </p>
      {goalToday > 0 ? (
        <p className="text-sm">
          {t('today.week.goalTasksToday', { count: goalToday })}
        </p>
      ) : null}
    </section>
  )
}
