import type { ReactNode } from 'react'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'

interface GuideBarProps {
  title: string
  text: string
  /** The step on show, from 1, and how many there are; left out for a single message. */
  step?: number
  total?: number
  /** The buttons at its end. */
  children: ReactNode
  className?: string
}

/** What the guide says, in the bar at the bottom of the page, with the buttons that move it on. */
export function GuideBar({
  title,
  text,
  step,
  total = 0,
  children,
  className,
}: GuideBarProps) {
  return (
    <section
      data-guide-bar
      aria-label={t('guide.label')}
      className={cn(
        'z-30 flex animate-in flex-wrap items-center gap-x-6 gap-y-3 rounded-[22px] border border-foreground/20 bg-popover p-3 text-popover-foreground shadow-lg fade-in-0 slide-in-from-bottom-6 sm:ps-7',
        className,
      )}
    >
      <div className="min-w-56 flex-1 max-sm:px-2 max-sm:pt-1">
        {step ? (
          <div className="mb-1.5 flex gap-1.5">
            <span className="sr-only">
              {t('guide.step', { current: Math.min(step, total), total })}
            </span>
            {Array.from({ length: total }, (_, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="h-1 w-6 overflow-hidden rounded-full bg-border"
              >
                {/* Fills from where reading starts; the step just reached also on a bar that just came. */}
                <span
                  className={cn(
                    'block h-full origin-left rounded-full bg-primary transition-transform duration-(--motion-leave) rtl:origin-right',
                    index < step ? 'scale-x-100' : 'scale-x-0',
                    index === step - 1 && 'starting:scale-x-0',
                  )}
                />
              </span>
            ))}
          </div>
        ) : null}
        <div aria-live="polite">
          <div key={title} className="animate-in fade-in-0">
            <h2 className="text-lg font-medium">{title}</h2>
            <p className="text-[15px] text-muted-foreground">{text}</p>
          </div>
        </div>
      </div>
      <div className="flex gap-1 *:min-h-12 *:rounded-[14px] *:px-5 *:text-base max-sm:flex-1 max-sm:*:data-[variant=default]:flex-1">
        {children}
      </div>
    </section>
  )
}
