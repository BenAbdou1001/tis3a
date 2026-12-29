import type { Swatch } from '@tis3a/contracts'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { DragGrip } from '@/shared/components/common/DragGrip'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'

interface SubCategoryRowProps {
  swatch: Swatch
  /** Names the buttons ("نقل … إلى الأعلى"). */
  name: string
  isFirst: boolean
  isLast: boolean
  onMove: (step: -1 | 1) => void
  onDrag: (from: number, to: number) => void
  onRemove: () => void
  /** The inline name input. */
  children: ReactNode
  error?: string
  /** Set on the error text; the name input points to it with `aria-describedby`. */
  errorId: string
}

// Up and down stay focusable at the ends (`aria-disabled`), so keyboard focus is never lost after a move.
export function SubCategoryRow({
  swatch,
  name,
  isFirst,
  isLast,
  onMove,
  onDrag,
  onRemove,
  children,
  error,
  errorId,
}: SubCategoryRowProps) {
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-1 rounded-lg border border-border bg-background ps-1">
        <DragGrip onMove={onDrag} />
        <Dot swatch={swatch} />
        <div className="min-w-0 flex-1">{children}</div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 aria-disabled:opacity-50"
          aria-label={t('areas.subs.moveUp', { name })}
          aria-disabled={isFirst}
          onClick={() => (isFirst ? undefined : onMove(-1))}
        >
          <ChevronUp aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 aria-disabled:opacity-50"
          aria-label={t('areas.subs.moveDown', { name })}
          aria-disabled={isLast}
          onClick={() => (isLast ? undefined : onMove(1))}
        >
          <ChevronDown aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t('areas.subs.remove', { name })}
          onClick={onRemove}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      {error ? (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </li>
  )
}
