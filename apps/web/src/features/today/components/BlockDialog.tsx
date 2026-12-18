import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { FormDialog } from '@/shared/components/common/FormDialog'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { hm, hmRange } from '@/shared/lib/date'
import type { TodayArea, TodayBlock } from '../types'

interface BlockDialogProps {
  block: TodayBlock
  minute: number
  areas: TodayArea[]
  /** The block's Focus/Rest choice (settings feature). */
  blockType: ReactNode
  onLog: () => void
  onClose: () => void
}

/** A block of today: log work in it once it has started, and keep it for Focus or Rest. Mounted to open. */
export function BlockDialog({
  block,
  minute,
  areas,
  blockType,
  onLog,
  onClose,
}: BlockDialogProps) {
  const started = block.start <= minute
  const area =
    block.type === 'focus' && block.areaId
      ? areas.find((a) => a.id === block.areaId)
      : undefined
  return (
    <FormDialog
      title={t(`blocks.${block.name}`)}
      description={t('today.block.description')}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
        <span className="font-num">{hmRange(block.start, block.end)}</span>
        <span aria-hidden="true">·</span>
        {area ? (
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Dot swatch={area.swatch} className="size-2" />
            {area.name}
          </span>
        ) : (
          <span>
            {t(
              block.type === 'focus'
                ? 'today.agenda.focusTime'
                : 'today.agenda.rest',
            )}
          </span>
        )}
      </p>
      {started ? (
        <Button className="min-h-11 self-start" onClick={onLog}>
          <Plus aria-hidden="true" />
          {t('today.block.logHere')}
        </Button>
      ) : (
        <p className="text-sm">
          {t('today.block.notStarted', { time: hm(block.start) })}
        </p>
      )}
      <div className="border-t pt-4">{blockType}</div>
      <Button variant="outline" className="min-h-11 self-end" onClick={onClose}>
        {t('today.block.close')}
      </Button>
    </FormDialog>
  )
}
