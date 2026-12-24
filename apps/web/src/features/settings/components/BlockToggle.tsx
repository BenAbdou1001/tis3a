import { Coffee, Target } from 'lucide-react'
import type { BlockType } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'
import type { BlockRow } from '../types'

interface BlockToggleProps {
  row: BlockRow
  onChange: (type: BlockType) => void
}

/** One block as a button that switches it between Focus and Rest; a block that does not come today can still be set. */
export function BlockToggle({ row, onChange }: BlockToggleProps) {
  const focus = row.type === 'focus'
  const Icon = focus ? Target : Coffee
  return (
    <button
      type="button"
      onClick={() => onChange(focus ? 'rest' : 'focus')}
      className={cn(
        'flex min-h-19 w-full cursor-pointer flex-col justify-center gap-1 rounded-2xl border border-transparent px-3.5 py-3 text-start transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none',
        !row.exists
          ? 'border-dashed border-border text-muted-foreground hover:border-solid'
          : focus
            ? 'bg-accent text-accent-foreground hover:border-primary/40'
            : 'bg-background text-foreground hover:border-border',
      )}
    >
      <span className="flex items-center gap-2 text-sm font-medium">
        <Icon
          aria-hidden="true"
          className="size-4.5 shrink-0 animate-in fade-in-0 zoom-in-50"
        />
        <span className="sr-only">{t(`blocks.${row.block}`)}:</span>{' '}
        {t(focus ? 'settings.day.focus' : 'settings.day.rest')}
      </span>{' '}
      <span className="text-xs">
        {row.exists ? (
          <bdi dir="ltr" className="font-num">
            {row.start}–{row.end}
          </bdi>
        ) : (
          t('settings.day.absent')
        )}
      </span>
    </button>
  )
}
