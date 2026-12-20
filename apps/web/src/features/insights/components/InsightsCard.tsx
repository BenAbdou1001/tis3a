import { useId } from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

interface InsightsCardProps {
  title: string
  children: ReactNode
  /** The last card of a column stretches, so both columns end together. */
  grow?: boolean
}

/** One Insights card: a 16/500 title, then its content. */
export function InsightsCard({ title, children, grow }: InsightsCardProps) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground sm:p-6',
        grow && 'flex-1',
      )}
    >
      <h2 id={id} className="text-base font-medium">
        {title}
      </h2>
      {children}
    </section>
  )
}

export const Muted = ({ children }: { children: ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
)
