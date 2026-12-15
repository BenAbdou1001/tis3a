import type { ReactNode } from 'react'
import { useId } from 'react'

interface SettingsRowProps {
  title: string
  children: ReactNode
}

/** One card of the page: a 16/500 title and its controls. */
export function SettingsRow({ title, children }: SettingsRowProps) {
  const id = useId()
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground sm:p-5"
    >
      <h2 id={id} className="text-base font-medium">
        {title}
      </h2>
      {children}
    </section>
  )
}
