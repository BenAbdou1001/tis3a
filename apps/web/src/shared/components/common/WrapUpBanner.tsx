import { ArrowRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { t } from '@/shared/i18n/t'
import { WrapUpLink } from './WrapUpLink'

interface WrapUpBannerProps {
  title: string
  text: ReactNode
  /** What a page adds beside it, as its guide. */
  children?: ReactNode
}

/** The one look of the way into the wrap-up, on Today and on Week. */
export function WrapUpBanner({ title, text, children }: WrapUpBannerProps) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-2xl border bg-card p-5 ring-1 ring-primary/35 sm:p-7">
      <div className="flex min-w-44 flex-1 flex-col gap-1">
        <h2 className="text-xl font-medium">{title}</h2>
        <p className="text-muted-foreground">{text}</p>
      </div>
      <WrapUpLink className="min-h-12 px-6 text-base max-sm:w-full has-[>svg]:px-6">
        {t('today.wrapUp.action')}
        <ArrowRight aria-hidden="true" className="rtl:rotate-180" />
      </WrapUpLink>
      {children}
    </section>
  )
}
