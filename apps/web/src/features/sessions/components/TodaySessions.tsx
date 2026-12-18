import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { errorMessage, t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import { logAreasOptions, useWeekSessions } from '../api/queries'
import { LogWorkDialog } from './LogWorkDialog'
import { SessionDialog } from './SessionDialog'

/**
 * Today's sessions with "سجّل عملًا سابقًا", each opening the session dialog.
 * shortcut: stands in on /today until W2.5's agenda mounts the dialogs from its blocks and sessions.
 */
export function TodaySessions() {
  const { me, week, sessions } = useWeekSessions()
  const areas = useQuery(logAreasOptions())
  const [logging, setLogging] = useState(false)
  // The id only: the row itself is read from the query, so a refetch never leaves a stale copy open.
  const [openedId, setOpenedId] = useState<string | null>(null)
  const today = sessions.data?.filter((s) => s.date === week?.today)
  const opened = today?.find((s) => s.id === openedId)
  const error = me.error ?? sessions.error
  const swatchOf = (areaId: string) =>
    areas.data?.find((area) => area.id === areaId)?.swatch

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 text-base font-medium">
          {t('sessions.today.title')}
        </h2>
        <Button
          variant="ghost"
          className="min-h-11"
          onClick={() => setLogging(true)}
        >
          <Plus aria-hidden="true" />
          {t('sessions.log.open')}
        </Button>
      </div>
      {error ? (
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{errorMessage(error)}</p>
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void (me.error ? me.refetch() : sessions.refetch())}
          >
            {t('common.retry')}
          </Button>
        </div>
      ) : !today ? (
        <output aria-busy="true" aria-label={t('common.pending')}>
          <Skeleton className="h-11 w-full" />
        </output>
      ) : today.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('sessions.today.empty')}
        </p>
      ) : (
        <ul className="flex flex-col">
          {today.map((session) => {
            const swatch = swatchOf(session.areaId)
            const from = hm(session.start)
            const to = hm(session.end)
            return (
              <li key={session.id}>
                <Button
                  variant="ghost"
                  className="min-h-11 w-full justify-start gap-3"
                  onClick={() => setOpenedId(session.id)}
                >
                  {swatch ? <Dot swatch={swatch} /> : null}
                  <span className="font-num">
                    {from}–{to}
                  </span>
                  <span className="flex-1 truncate text-start">
                    {session.areaName ?? t('sessions.session.archivedArea')}
                    {session.taskTitle ? ` · ${session.taskTitle}` : ''}
                  </span>
                  <span className="text-muted-foreground">
                    {duration(session.minutes)}
                  </span>
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      {logging ? <LogWorkDialog onClose={() => setLogging(false)} /> : null}
      {opened ? (
        <SessionDialog
          session={opened}
          swatch={swatchOf(opened.areaId)}
          onClose={() => setOpenedId(null)}
        />
      ) : null}
    </section>
  )
}
