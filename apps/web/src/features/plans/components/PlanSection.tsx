import { useId } from 'react'
import type { ReactNode } from 'react'

interface PlanSectionProps {
  title: string
  hint?: string
  /** Sits at the end of the title row. */
  action?: ReactNode
  children: ReactNode
}

/** One card of the plan: a title, an optional hint, its controls. */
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
      className="flex flex-col gap-6 rounded-[24px] bg-card p-5 lg:p-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <div className="flex flex-col gap-1">
          <h2 id={id} className="text-xl font-medium">
            {title}
          </h2>
          {hint ? <p className="text-muted-foreground">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
