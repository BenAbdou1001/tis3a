import { Moon } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'
import { toast } from '@/shared/stores/toast-store'
import { useUndoClose } from '../api/mutations'
import { useClosePreview } from '../api/queries'
import type { CloseDay, CloseHabit } from '../types'
import { CloseDialog } from './CloseDialog'
import { ShareDialog } from './ShareDialog'

interface EveningReviewProps {
  /** Today from Maghrib on (the Today page mounts the card then). */
  day: CloseDay
  /** A habit's check (habits feature), for the undone habits of the close dialog. */
  habitCheck: (habit: CloseHabit) => ReactNode
}

const isDone = (habit: CloseHabit) =>
  habit.status === 'done' || habit.status === 'late'

/** "مراجعة المساء" (FR-01, FR-03): today's figures, then the close from Isha; once closed, "خُتم اليوم" with Undo until Fajr. */
export function EveningReview({ day, habitCheck }: EveningReviewProps) {
  const preview = useClosePreview(day.date, day.afterIsha)
  const undo = useUndoClose()
  const [opened, setOpened] = useState<'close' | 'share' | null>(null)
  // The trigger leaves once the day is closed: focus comes back to the card's title.
  const titleRef = useRef<HTMLHeadingElement>(null)
  const ishaId = useId()
  const minutes = day.sessions.reduce((sum, s) => sum + s.minutes, 0)
  const openHabits = day.habits.filter((habit) => !isDone(habit)).length
  const closed = preview.data?.close

  const handleClosed = (closeId: string, mode: 'quiet' | 'share') => {
    if (mode === 'share') {
      setOpened('share')
      return
    }
    setOpened(null)
    titleRef.current?.focus()
    toast(t('close.dialog.closedToast'), {
      action: { label: t('common.undo'), onClick: () => undo.mutate(closeId) },
    })
  }

  let footer: ReactNode
  if (!day.afterIsha) {
    footer = (
      <div className="flex items-center gap-3">
        <Button className="min-h-11" disabled aria-describedby={ishaId}>
          <Moon aria-hidden="true" />
          {t('close.review.action')}
        </Button>
        <span id={ishaId} className="text-xs text-muted-foreground">
          {t('close.review.afterIsha')}
        </span>
      </div>
    )
  } else if (preview.error) {
    footer = (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className="text-sm">
          {t('close.review.failed')} {errorMessage(preview.error)}
        </p>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => void preview.refetch()}
        >
          {t('common.retry')}
        </Button>
      </div>
    )
  } else if (!preview.data) {
    footer = (
      <output aria-busy="true" aria-label={t('common.pending')}>
        <Skeleton className="h-11 w-36" />
      </output>
    )
  } else if (closed) {
    footer = (
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{t('close.review.closed')}</p>
        {day.now < closed.locksAt ? (
          <Button
            variant="outline"
            className="min-h-11"
            disabled={undo.isPending}
            onClick={() => undo.mutate(closed.id)}
          >
            {t('common.undo')}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">
            {t('close.review.locked')}
          </span>
        )}
      </div>
    )
  } else {
    footer = (
      <Button className="min-h-11" onClick={() => setOpened('close')}>
        <Moon aria-hidden="true" />
        {t('close.review.action')}
      </Button>
    )
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 ring-1 ring-primary/35 sm:p-6">
      <header className="flex flex-col gap-1">
        <h2
          ref={titleRef}
          tabIndex={-1}
          className="text-base font-medium outline-none"
        >
          {t('close.review.title')}
        </h2>
        <p className="text-xs text-muted-foreground">
          {t('close.review.subtitle')}
        </p>
      </header>
      <ul className="flex flex-col gap-1.5 text-sm">
        <li>
          {day.sessions.length
            ? t('close.review.figures', {
                duration: duration(minutes),
                sessions: t('close.sessions', { count: day.sessions.length }),
              })
            : t('close.review.noSessions')}
        </li>
        <li className={openHabits ? 'text-warning' : undefined}>
          {openHabits
            ? t('close.review.openHabits', { count: openHabits })
            : t('close.review.allHabits')}
        </li>
        {day.openTasks > 0 ? (
          <li>{t('close.review.openTasks', { count: day.openTasks })}</li>
        ) : null}
      </ul>
      {footer}
      {opened === 'close' && preview.data ? (
        <CloseDialog
          day={day}
          preview={preview.data}
          habitCheck={habitCheck}
          onClosed={handleClosed}
          onCancel={() => setOpened(null)}
        />
      ) : null}
      {opened === 'share' && closed && preview.data ? (
        <ShareDialog
          close={closed}
          preview={preview.data}
          day={day}
          onClose={() => {
            setOpened(null)
            titleRef.current?.focus()
          }}
        />
      ) : null}
    </section>
  )
}
