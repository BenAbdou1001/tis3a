import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Square } from 'lucide-react'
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
  const nowMs = useNow(1000)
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
    // Below lg the top bar has no room for it beside the tabs: a line of its own, after quick add and account.
    <span className="flex justify-end max-lg:order-last max-lg:basis-full">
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
