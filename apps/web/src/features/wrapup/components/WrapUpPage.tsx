import type { ReactNode } from 'react'
import { useState } from 'react'
import { Link, useHydrated, useNavigate } from '@tanstack/react-router'
import { EmptyState } from '@/shared/components/common/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { errorMessage, t } from '@/shared/i18n/t'
import { setSessionFlag, weekReviewedFlag } from '@/shared/lib/session-flags'
import { weekNumber } from '@/shared/lib/week'
import {
  useFirstWeek,
  useFirstWeekStore,
} from '@/shared/stores/first-week-store'
import { toast } from '@/shared/stores/toast-store'
import { ApiError } from '@/shared/types'
import { useRecap, useWrapUpWeek } from '../api/queries'
import { recapFrom } from '../lib/recap'
import { useWrapUpStore } from '../stores/wrapup-store'
import type { LastRing } from '../types'
import { WeekCard } from './WeekCard'
import { WrapUpFlow } from './WrapUpFlow'
import type { NextWeekInput } from './WrapUpFlow'
import { WrapUpSkeleton } from './WrapUpSkeleton'

export type { NextWeekInput } from './WrapUpFlow'

interface WrapUpPageProps {
  nextWeek: (input: NextWeekInput) => ReactNode
}

/** The review of the open week (last week while still open, else this one), the plan of the next, the share image; then Today. */
export function WrapUpPage({ nextWeek }: WrapUpPageProps) {
  // The guide is in the browser: a page drawn on the server would not know of it.
  const isHydrated = useHydrated()
  const navigate = useNavigate()
  const week = useWrapUpWeek()
  const open = week.data && !week.data.done ? week.data : undefined
  const recap = useRecap(open?.weekStart)
  const owner = week.data?.userId
  const { review } = useFirstWeek(owner)
  const update = useFirstWeekStore((state) => state.update)
  const reset = useWrapUpStore((state) => state.reset)
  // Once sent the queries move on to the next week: the image is still of this one.
  const [sent, setSent] = useState<{
    weekStart: string
    ring: LastRing | null
    guided: boolean
    isFirst: boolean
    hasImage: boolean
  } | null>(null)

  const leave = (guided: boolean, isFirst: boolean) => {
    if (guided && owner) {
      update(owner, { review: null, today: isFirst ? 'reviewed' : null })
    }
    // Today says it itself after a first week.
    if (!isFirst) {
      toast(t('wrapup.ready'))
    }
    void navigate({ to: '/today' }).then(reset)
  }

  if (sent) {
    // A week without sessions has no image: straight to Today.
    return sent.hasImage ? (
      <WeekCard
        weekStart={sent.weekStart}
        ring={sent.ring}
        guided={sent.guided}
        onLeave={() => leave(sent.guided, sent.isFirst)}
      />
    ) : (
      <WrapUpSkeleton />
    )
  }
  // Data first: a failed refetch (after a carry-over error) keeps the flow and what was typed in it.
  if (recap.data && open && isHydrated) {
    const { weekStart, days, loggedMinutes } = recap.data
    // A first week that this week, or one before it, held.
    const from = review && review <= (days.at(-1)?.date ?? '') ? review : null
    const guided = from !== null
    const isFirst = guided && from >= weekStart
    return (
      <WrapUpFlow
        // Choices are kept per user and week: another account in this tab starts over.
        key={`${open.userId}:${weekStart}`}
        week={open}
        recap={isFirst ? recapFrom(recap.data, from) : recap.data}
        guide={guided ? { isFirst } : null}
        nextWeek={nextWeek}
        onSent={(ring) => {
          setSessionFlag(weekReviewedFlag(weekStart))
          setSent({
            weekStart,
            ring,
            guided,
            isFirst,
            hasImage: loggedMinutes > 0,
          })
          if (!loggedMinutes) {
            leave(guided, isFirst)
          }
        }}
      />
    )
  }
  if (week.data?.done) {
    return (
      <EmptyState
        title={t('wrapup.done.title', { n: weekNumber(week.data.weekStart) })}
        description={t('wrapup.done.description', {
          next: weekNumber(week.data.nextWeekStart),
        })}
        action={
          <Button asChild className="min-h-11">
            <Link to="/today">{t('wrapup.empty.action')}</Link>
          </Button>
        }
      />
    )
  }
  const error = week.error ?? recap.error
  if (error) {
    if (
      error instanceof ApiError &&
      error.module === 'plans' &&
      error.statusCodeKey === 'notFound'
    ) {
      return (
        <EmptyState
          title={t('wrapup.empty.title')}
          description={t('wrapup.empty.description')}
          action={
            <Button asChild variant="outline" className="min-h-11">
              <Link to="/today">{t('wrapup.empty.action')}</Link>
            </Button>
          }
        />
      )
    }
    return (
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5 sm:p-6"
      >
        <p className="text-sm">{errorMessage(error)}</p>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => {
            week.retry()
            recap.retry()
          }}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  }
  return <WrapUpSkeleton />
}
