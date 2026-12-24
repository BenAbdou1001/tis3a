import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

interface CollapseProps {
  open: boolean
  children: ReactNode
  className?: string
}

/** What a row or a button opens in place: it unfolds, and folds back the same way. Closed, it stays out of reach. */
export function Collapse({ open, children, className }: CollapseProps) {
  return (
    <div
      inert={!open}
      aria-hidden={!open}
      className={cn(
        'grid transition-[grid-template-rows,opacity,margin] duration-(--motion-move) starting:grid-rows-[0fr] starting:opacity-0',
        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0',
        className,
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}
