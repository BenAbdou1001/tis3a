import { useId } from 'react'
import type { ReactNode } from 'react'

interface PlanSectionProps {
  title: string
  hint?: string
  /** Sits at the end of the title row (the points total). */
  action?: ReactNode
  children: ReactNode
}

/** One card of the plan form: a 16/500 title, an optional hint, its controls. */
export function PlanSection({
  title,
  hint,
  action,
  children,
}: PlanSectionProps) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id={id} className="text-base font-medium">
            {title}
          </h2>
          {hint ? (
            <p className="text-sm text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
