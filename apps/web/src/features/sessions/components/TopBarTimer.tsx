import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { RotateCw, Square } from 'lucide-react'
import { useEffect } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { useNow } from '@/shared/hooks/use-now'
import { t } from '@/shared/i18n/t'
import { elapsedSeconds, readout } from '@/shared/lib/timer'
import { useStopTimer } from '../api/mutations'
import { logAreasOptions, timerOptions } from '../api/queries'
import type { LogArea, Timer } from '../types'

/** The running timer on every page (prototype LiveTimer): nothing without one. */
export function TopBarTimer() {
  const timer = useQuery(timerOptions())
  const areas = useQuery(logAreasOptions())
  const stop = useStopTimer()
  if (timer.data === undefined && timer.error) {
    return <TimerFailed onRetry={() => void timer.refetch()} />
  }
  // Loading, or no running timer: nothing to show (a placeholder would shift the bar for most visits).
  if (!timer.data) {
    return null
  }
  return (
    <TimerChip
      timer={timer.data}
      receivedAt={timer.dataUpdatedAt}
      area={areas.data?.find((a) => a.id === timer.data?.areaId)}
      stopping={stop.isPending}
      onStop={() => stop.mutate()}
    />
  )
}

// Below lg the top bar has no room for the timer beside the tabs: a line of its own, after quick add and account.
const LINE = 'flex justify-end max-lg:order-last max-lg:basis-full'

/** The timer could not be read: says so (in words from md, where the bar has room) and offers a retry. */
function TimerFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <span className={LINE}>
      <Button
        variant="outline"
        onClick={onRetry}
        aria-label={`${t('sessions.timer.failed')}${t('common.listSeparator')}${t('common.retry')}`}
        title={t('sessions.timer.failed')}
        className="min-h-11 rounded-full"
      >
        <RotateCw aria-hidden="true" />
        <span className="hidden md:inline">{t('sessions.timer.failed')}</span>
      </Button>
    </span>
  )
}

interface TimerChipProps {
  timer: Timer
  receivedAt: number
  area: LogArea | undefined
  stopping: boolean
  onStop: () => void
}

function TimerChip({
  timer,
  receivedAt,
  area,
  stopping,
  onStop,
}: TimerChipProps) {
  const nowMs = useNow(receivedAt, 1000)
  const time = readout(timer, elapsedSeconds(timer, receivedAt, nowMs)).text
  const title = t('sessions.timer.title', { time })

  // FR-05: the tab shows the running time; the app's own title comes back when the timer ends.
  useEffect(() => {
    const before = document.title
    return () => {
      document.title = before
    }
  }, [])
  useEffect(() => {
    document.title = title
  }, [title])

  return (
    <span className={LINE}>
      <span className="flex min-h-11 items-center rounded-full border bg-card sm:pe-1">
        <Link
          to="/today"
          aria-label={t('sessions.timer.label', {
            time,
            area: area?.name ?? t('sessions.timer.focus'),
          })}
          className="flex min-h-11 items-center gap-2 rounded-full px-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {area ? (
            <Dot
              swatch={area.swatch}
              className="size-2 motion-safe:animate-pulse"
            />
          ) : (
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-primary motion-safe:animate-pulse"
            />
          )}
          <span className="hidden text-xs text-muted-foreground md:inline">
            {area?.name ?? t('sessions.timer.focus')}
          </span>
          <span dir="ltr" className="font-num text-sm">
            {time}
          </span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('sessions.timer.stop')}
          disabled={stopping}
          onClick={onStop}
          className="hidden size-11 rounded-full sm:inline-flex"
        >
          <Square aria-hidden="true" className="size-3 fill-current" />
        </Button>
      </span>
    </span>
  )
}
