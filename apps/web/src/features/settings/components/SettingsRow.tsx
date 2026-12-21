import type { ReactNode } from 'react'
import { useId } from 'react'

interface SettingsRowProps {
  /** The section's anchor, for the page's section list. */
  id: string
  title: string
  /** One line under the title: what the section is for, when the title alone does not say. */
  description?: string
  /** `SettingsItem`s, or blocks padded the same way; hairlines split them. */
  children: ReactNode
}

/** One section of the page: an 18/600 title over a card whose rows are split by hairlines. */
export function SettingsRow({
  id,
  title,
  description,
  children,
}: SettingsRowProps) {
  const titleId = useId()
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="flex scroll-mt-20 flex-col gap-3 lg:scroll-mt-6"
    >
      <div className="flex flex-col gap-1 px-1">
        <h2 id={titleId} className="header-xs text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="paragraph-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="flex flex-col divide-y rounded-2xl border bg-card text-card-foreground">
        {children}
      </div>
    </section>
  )
}
