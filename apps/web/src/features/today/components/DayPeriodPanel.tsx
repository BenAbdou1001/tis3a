import type { Block } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { hmRange, weekdayName } from '@/shared/lib/date'
import type { TodayArea, TodayBlock, TodayWork } from '../types'
import { BlockParts } from './BlockParts'
import { BlockWork } from './BlockWork'

interface DayPeriodPanelProps {
  /** `YYYY-MM-DD`. */
  date: string
  name: Block
  /** The block while something of it is left to plan, else `null`. */
  block: TodayBlock | null
  /** The minute of the day it is looked at from; 0 on a coming day. */
  minute: number
  areas: TodayArea[]
  /** The work done in it, oldest first. */
  sessions: TodayWork[]
  onSession: (id: string) => void
  /** Absent before the period begins, and where no work can be added. */
  onLog?: () => void
}

/** A block of any day of the week: the work done in it, and what the rest of it is for. */
export function DayPeriodPanel({
  date,
  name,
  block,
  minute,
  areas,
  sessions,
  onSession,
  onLog,
}: DayPeriodPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="px-3 pt-2 text-base font-medium">
        {t('today.week.title', {
          day: weekdayName(date),
          block: t(`blocks.${name}`),
        })}
      </h3>
      {sessions.length > 0 || onLog ? (
        <BlockWork
          sessions={sessions}
          areas={areas}
          onSession={onSession}
          onLog={onLog}
        />
      ) : null}
      {block ? (
        <section className="flex flex-col gap-2 border-t pt-2">
          <p className="px-3 pt-2 font-num text-xs text-muted-foreground">
            {hmRange(Math.max(block.start, minute), block.end)}
          </p>
          <BlockParts
            block={block}
            minute={minute}
            areas={areas}
            titled={false}
            date={date}
          />
        </section>
      ) : null}
    </div>
  )
}
