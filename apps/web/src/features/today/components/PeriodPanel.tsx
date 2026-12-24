import { Play } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration, hm } from '@/shared/lib/date'
import { useStartTimer } from '../api/mutations'
import { targetOf } from '../lib/length'
import type { Length } from '../lib/length'
import { divisionOf, partAt } from '../lib/parts'
import type { TodayArea, TodayBlock, TodaySession, TodayTimer } from '../types'
import { BlockParts } from './BlockParts'
import { BlockWork } from './BlockWork'

interface PeriodPanelProps {
  block: TodayBlock
  minute: number
  /** In the order Today offers them. */
  areas: TodayArea[]
  /** Those filed under this block, oldest first. */
  sessions: TodaySession[]
  timer: TodayTimer | null
  /** The length chosen on the timer: "start now" uses it too. */
  length: Length
  onSession: (id: string) => void
  onLog: () => void
  onClose: () => void
}

/**
 * A block of today, beside its row. What is left of it can be divided between areas and rest, for today only; once it
 * has started, its area can be started and its work corrected.
 */
export function PeriodPanel({
  block,
  minute,
  areas,
  sessions,
  timer,
  length,
  onSession,
  onLog,
  onClose,
}: PeriodPanelProps) {
  const start = useStartTimer()
  const started = block.start <= minute
  const over = block.end <= minute
  const isNow = started && !over
  const part = isNow ? partAt(divisionOf(block, minute), minute) : undefined
  const area = areas.find((a) => a.id === part?.areaId)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5 px-3 pt-2">
        <h3 className="flex items-center gap-2 text-base font-medium">
          {t(`blocks.${block.name}`)}
          {isNow ? (
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs text-primary">
              {t('today.day.now')}
            </span>
          ) : null}
        </h3>
        <p className="text-sm text-muted-foreground">
          {isNow
            ? t('today.block.left', {
                length: duration(block.end - minute),
                to: hm(block.end),
              })
            : t('today.block.range', {
                from: hm(block.start),
                to: hm(block.end),
              })}
        </p>
      </div>
      {area && timer?.areaId !== area.id ? (
        <Button
          className="mx-3 min-h-11 rounded-full"
          disabled={start.isPending}
          onClick={() => {
            start.mutate({
              areaId: area.id,
              targetMinutes: targetOf(length),
              switching: timer !== null,
            })
            onClose()
          }}
        >
          <Play aria-hidden="true" className="fill-current" />
          {t('today.block.startNow', { area: area.name })}
        </Button>
      ) : null}
      {started ? (
        <BlockWork
          sessions={sessions}
          areas={areas}
          onSession={onSession}
          onLog={onLog}
        />
      ) : null}
      {over ? null : (
        <BlockParts
          block={block}
          minute={minute}
          areas={areas}
          titled={isNow}
        />
      )}
    </div>
  )
}
