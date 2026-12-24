import { Pencil, Plus } from 'lucide-react'
import { Dot } from '@/shared/components/common/Dot'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration, hm, hmRange } from '@/shared/lib/date'
import type { TodayArea, TodayWork } from '../types'

interface BlockWorkProps {
  /** Oldest first. */
  sessions: TodayWork[]
  areas: TodayArea[]
  onSession: (id: string) => void
  /** Absent where no work can be added. */
  onLog?: () => void
}

/** The work done in the block, each session to correct, and work that was forgotten. */
export function BlockWork({
  sessions,
  areas,
  onSession,
  onLog,
}: BlockWorkProps) {
  return (
    <div className="flex flex-col">
      {sessions.length > 0 ? (
        <>
          <h4 className="px-3 text-xs text-muted-foreground">
            {t('today.block.worked')}
          </h4>
          <ul className="m-0 flex list-none flex-col p-0">
            {sessions.map((session) => {
              const swatch = areas.find((a) => a.id === session.areaId)?.swatch
              const name = session.areaName ?? t('today.timer.archivedArea')
              return (
                <li key={session.id}>
                  <button
                    type="button"
                    aria-label={t('today.block.session', {
                      area: name,
                      time: hm(session.start),
                      length: duration(session.minutes),
                    })}
                    onClick={() => onSession(session.id)}
                    className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-start text-sm hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                  >
                    {swatch ? <Dot swatch={swatch} className="size-3" /> : null}
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{name}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {hmRange(
                          session.start,
                          session.start + session.minutes,
                        )}
                        {session.taskTitle ? ` · ${session.taskTitle}` : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs">
                      {duration(session.minutes)}
                    </span>
                    <Pencil
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      ) : null}
      {onLog ? (
        <Button
          variant="ghost"
          className="min-h-11 justify-start rounded-xl px-3 font-normal text-muted-foreground"
          onClick={onLog}
        >
          <Plus aria-hidden="true" />
          {t('today.block.addForgotten')}
        </Button>
      ) : null}
    </div>
  )
}
