import { Moon, Share2 } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import { hasSessionFlag, setSessionFlag } from '@/shared/lib/session-flags'
import { SWATCH_SOFT } from '@/shared/lib/swatch'
import { cn } from '@/shared/lib/utils'
import type { EveningGuide } from '@/shared/stores/first-week-store'
import { toast } from '@/shared/stores/toast-store'
import { useUndoClose } from '../api/mutations'
import { closableDate, useClosePreview } from '../api/queries'
import type { CloseDay, CloseHabit } from '../types'
import { CloseSky } from './CloseSky'
import { FirstCloseGuide } from './FirstCloseGuide'
import { ShareDialog } from './ShareDialog'

interface EveningReviewProps {
  day: CloseDay
  /** The guide of the first week: it leads the first close. */
  guide: EveningGuide
  /** A habit's check (habits feature), for the undone habits of the closing sky; `date` when that day is yesterday. */
  habitCheck: (habit: CloseHabit, date?: string) => ReactNode
}

const isDone = (habit: CloseHabit) =>
  habit.status === 'done' || habit.status === 'late'

const laterFlag = (date: string) => `close-guide-later:${date}`
const leftFlag = (date: string) => `close-left:${date}`
const never = () => () => {}

/**
 * The day's end on Today: from Maghrib its figures, from Isha its close ("ختام اليوم"), then "خُتم اليوم" with its card and
 * Undo. Until Isha a worked day left open yesterday is offered instead.
 */
export function EveningReview({ day, guide, habitCheck }: EveningReviewProps) {
  const yesterday = !day.afterIsha
  const date = closableDate(day.date, day.afterIsha)
  const preview = useClosePreview(date)
  const undo = useUndoClose()
  // Named by its day: at Isha the offer moves on to today, and what was open for yesterday goes.
  const [opened, setOpened] = useState<
    | {
        kind: 'close'
        date: string
        from: { x: number; y: number }
        guided: boolean
      }
    | { kind: 'share'; date: string }
    | null
  >(null)
  const [left, setLeft] = useState(false)
  const leftBefore = useSyncExternalStore(
    never,
    () => hasSessionFlag(leftFlag(date)),
    () => false,
  )
  // The trigger leaves once the day is closed: focus comes back to the card's title.
  const titleRef = useRef<HTMLHeadingElement>(null)
  const closed = preview.data?.close
  const hasNext = Boolean(preview.data?.tomorrow?.areaId)
  const missed =
    yesterday &&
    !left &&
    !leftBefore &&
    preview.data !== undefined &&
    !closed &&
    preview.data.sessionCount > 0

  // The first close: led from the first planned day on, until one is closed.
  const { from, slot, update } = guide
  const isFirst = date === from
  const reached = Boolean(from && date >= from)
  const [later, setLater] = useState(false)
  // Once closed: tomorrow (or the day under way), then the dot goes back into the logo.
  const [ending, setEnding] = useState<'end' | 'home' | null>(null)
  const guided =
    reached &&
    preview.data !== undefined &&
    !closed &&
    (missed || !yesterday) &&
    !later &&
    !hasSessionFlag(laterFlag(date))
  useEffect(() => {
    if (guided) {
      // One guide at a time: that of the first session gives way.
      update({ today: null })
    }
  }, [guided, update])
  useEffect(() => {
    if (reached && closed) {
      update({ evening: null })
    }
  }, [reached, closed, update])
  const endGuide = useCallback(() => setEnding(null), [])

  const openSky = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    setOpened({
      kind: 'close',
      date,
      from: { x: box.x + box.width / 2, y: box.y + box.height / 2 },
      guided,
    })
  }
  const leaveSky = () => {
    setOpened(null)
    if (closed) {
      if (opened?.kind === 'close' && opened.guided) {
        setEnding('end')
      }
      titleRef.current?.focus()
      toast(
        yesterday
          ? t('close.review.closedYesterday')
          : t('close.review.closedToast'),
        {
          action: {
            label: t('common.undo'),
            onClick: () => undo.mutate(closed.id),
          },
        },
      )
    }
  }

  let card: ReactNode = null
  if (missed && preview.data) {
    card = (
      <>
        <header className="flex flex-col gap-1">
          <h2 className="text-base font-medium">{t('close.review.missed')}</h2>
          <p className="text-sm text-muted-foreground">
            {t('close.review.figures', {
              duration: duration(preview.data.minutes),
              sessions: t('close.sessions', {
                count: preview.data.sessionCount,
              }),
            })}
          </p>
        </header>
        <div className="flex flex-wrap gap-2">
          <Button data-guide="close" className="min-h-11" onClick={openSky}>
            <Moon aria-hidden="true" />
            {t('close.sky.submitYesterday')}
          </Button>
          <Button
            variant="ghost"
            className="min-h-11"
            onClick={() => {
              setSessionFlag(leftFlag(date))
              setLeft(true)
              if (guided) {
                setEnding('home')
              }
              // The card goes with its button: keyboard focus moves to the page, not back to the document.
              document.getElementById('main-content')?.focus()
            }}
          >
            {t('close.review.leave')}
          </Button>
        </div>
      </>
    )
  } else if (day.afterMaghrib) {
    const minutes = day.sessions.reduce((sum, s) => sum + s.minutes, 0)
    // One that begins tomorrow is not a habit of this day.
    const habits = day.habits.filter((habit) => habit.status !== 'tomorrow')
    const openHabits = habits.filter((habit) => !isDone(habit)).length
    let footer: ReactNode
    if (yesterday) {
      footer = (
        <p className="text-sm text-muted-foreground">
          {t('close.review.afterIsha')}
        </p>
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
      const { tomorrow } = preview.data
      const area = day.areas.find((entry) => entry.id === tomorrow?.areaId)
      footer = (
        <>
          {closed.note ? (
            <p className="text-sm text-muted-foreground">«{closed.note}»</p>
          ) : null}
          {tomorrow ? (
            <p
              data-guide="tomorrow"
              className={cn(
                'flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3 text-sm',
                area ? SWATCH_SOFT[area.swatch] : 'bg-background',
              )}
            >
              {area ? <Dot swatch={area.swatch} /> : null}
              <span className="font-medium">
                {t('close.sky.tomorrow')}{' '}
                {area?.name ?? t(`blocks.${tomorrow.block}`)}
              </span>
              {tomorrow.taskTitle ? (
                <span className="text-muted-foreground">
                  {tomorrow.taskTitle}
                </span>
              ) : null}
              <span className="ms-auto">
                {area ? `${t(`blocks.${tomorrow.block}`)} ` : null}
                <span className="font-num">{hm(tomorrow.start)}</span>
              </span>
            </p>
          ) : null}
        </>
      )
    } else {
      footer = (
        <Button
          data-guide="close"
          className="min-h-11 self-start"
          onClick={openSky}
        >
          <Moon aria-hidden="true" />
          {t('close.review.action')}
        </Button>
      )
    }
    card = (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <h2
            ref={titleRef}
            tabIndex={-1}
            className="me-auto text-base font-medium outline-none"
          >
            {closed && !yesterday
              ? t('close.review.closed')
              : t('close.review.title')}
          </h2>
          {closed && !yesterday ? (
            <>
              <Button
                variant="ghost"
                className="min-h-11"
                disabled={undo.isPending}
                onClick={() => undo.mutate(closed.id)}
              >
                {t('common.undo')}
              </Button>
              {/* A day without sessions has no image. */}
              {preview.data?.sessionCount ? (
                <Button
                  variant="outline"
                  className="min-h-11"
                  onClick={() => setOpened({ kind: 'share', date })}
                >
                  <Share2 aria-hidden="true" />
                  {t('close.share.share')}
                </Button>
              ) : null}
            </>
          ) : null}
        </div>
        {closed && !yesterday ? null : (
          <ul className="flex flex-col gap-1.5 text-sm">
            <li>
              {day.sessions.length
                ? t('close.review.figures', {
                    duration: duration(minutes),
                    sessions: t('close.sessions', {
                      count: day.sessions.length,
                    }),
                  })
                : t('close.review.noSessions')}
            </li>
            {habits.length > 0 ? (
              <li className={openHabits ? 'text-warning' : undefined}>
                {openHabits
                  ? t('close.review.openHabits', { count: openHabits })
                  : t('close.review.allHabits')}
              </li>
            ) : null}
            {day.openTasks > 0 ? (
              <li>{t('close.review.openTasks', { count: day.openTasks })}</li>
            ) : null}
          </ul>
        )}
        {footer}
      </>
    )
  }

  return (
    <>
      {card ? (
        <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 ring-1 ring-primary/35 sm:p-6">
          {card}
        </section>
      ) : null}
      {preview.data && opened?.kind === 'close' && opened.date === date ? (
        <CloseSky
          preview={preview.data}
          areas={day.areas}
          yesterday={yesterday}
          from={opened.from}
          guide={opened.guided ? { isFirst } : null}
          habitCheck={(habit) =>
            habitCheck(habit, yesterday ? date : undefined)
          }
          onClose={leaveSky}
        />
      ) : null}
      {slot && !opened && (guided || ending) ? (
        <FirstCloseGuide
          slot={slot}
          moment={ending ?? 'start'}
          yesterday={yesterday}
          isFirst={isFirst}
          isEmpty={!preview.data?.sessionCount}
          hasNext={hasNext}
          onLater={() => {
            setSessionFlag(laterFlag(date))
            setLater(true)
            setEnding('home')
          }}
          onEnd={() => setEnding('home')}
          onHome={endGuide}
        />
      ) : null}
      {preview.data &&
      closed &&
      opened?.kind === 'share' &&
      opened.date === date ? (
        <ShareDialog
          close={closed}
          onClose={() => {
            setOpened(null)
            titleRef.current?.focus()
          }}
        />
      ) : null}
    </>
  )
}
