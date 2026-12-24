import type { Block, Prayer } from '@tis3a/contracts'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { hmRange, weekdayName } from '@/shared/lib/date'
import type { TodayArea, TodayBlock, TodayWork } from '../types'
import { BlockParts } from './BlockParts'
import { BlockWork } from './BlockWork'

interface DayPeriodPanelProps {
  /** `YYYY-MM-DD`. */
  date: string
  /** The prayer the period follows. */
  prayer: Prayer
  /** What is left of it to plan, in day order; empty once it is over. */
  blocks: TodayBlock[]
  /** The minute of the day it is looked at from; 0 on a coming day. */
  minute: number
  areas: TodayArea[]
  /** The work done in it, oldest first. */
  sessions: TodayWork[]
  onSession: (id: string) => void
  /** Absent before the period begins, and where no work can be added. */
  onLog?: () => void
}

/** The time after a prayer on any day of the week: the work done in it, and what each block left is for. */
export function DayPeriodPanel({
  date,
  prayer,
  blocks,
  minute,
  areas,
  sessions,
  onSession,
  onLog,
}: DayPeriodPanelProps) {
  // The first block that is not simply rest; the others wait folded under their name.
  const [opened, setOpened] = useState<Block | undefined>(
    () =>
      (blocks.find((b) => b.type === 'focus' || b.division) ?? blocks[0])?.name,
  )
  return (
    <div className="flex flex-col gap-3">
      <h3 className="px-3 pt-2 text-base font-medium">
        {t('today.week.title', {
          day: weekdayName(date),
          prayer: t(`prayers.${prayer}`),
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
      {blocks.map((block) => {
        const title = (
          <>
            <span className="font-medium">{t(`blocks.${block.name}`)}</span>
            <span className="ms-auto font-num text-xs font-normal text-muted-foreground">
              {hmRange(Math.max(block.start, minute), block.end)}
            </span>
          </>
        )
        return (
          <section
            key={block.name}
            className="flex flex-col gap-2 border-t pt-2"
          >
            {opened === block.name ? (
              <>
                <h4 className="flex min-h-11 items-center gap-2 px-3 text-sm">
                  {title}
                </h4>
                <BlockParts
                  block={block}
                  minute={minute}
                  areas={areas}
                  titled={false}
                  date={date}
                />
              </>
            ) : (
              <Button
                variant="ghost"
                aria-expanded={false}
                className="min-h-11 w-full rounded-xl px-3"
                onClick={() => setOpened(block.name)}
              >
                {title}
                <ChevronDown aria-hidden="true" />
              </Button>
            )}
          </section>
        )
      })}
    </div>
  )
}
