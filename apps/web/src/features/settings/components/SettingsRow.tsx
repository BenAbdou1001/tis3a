import type { ReactNode } from 'react'
import { useId } from 'react'

interface SettingsRowProps {
  title: string
  /** One line under the title: what the section is for, when the title alone does not say. */
  description?: string
  /** Beside the title, such as "add". */
  action?: ReactNode
  /** `SettingsItem`s, or blocks padded the same way; hairlines split them. */
  children: ReactNode
}

/** One card of the page: its title at the top, its rows split by hairlines. */
export function SettingsRow({
  title,
  description,
  action,
  children,
}: SettingsRowProps) {
  const titleId = useId()
  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col divide-y rounded-3xl border bg-card text-card-foreground"
    >
      <div className="flex flex-wrap min-h-19 items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div className="flex flex-col gap-1.5">
          <h2 id={titleId} className="text-lg font-semibold text-foreground">
            {title}
          </h2>
          {description ? (
            <p className="paragraph-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
