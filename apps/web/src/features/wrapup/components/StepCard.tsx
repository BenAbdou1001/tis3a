import { useId } from 'react'
import type { ReactNode } from 'react'

interface StepCardProps {
  title: string
  hint?: string
  children: ReactNode
}

/** One card of a wrap-up step: a 16/500 title, an optional hint, its content. */
export function StepCard({ title, hint, children }: StepCardProps) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-base font-medium">
          {title}
        </h2>
        {hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </section>
  )
}
