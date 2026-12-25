import { Share2 } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'

interface WeekDoneCardProps {
  minutes: number
  /** Last week, wrapped up once this one had begun. */
  late: boolean
  onShare: () => void
}

/** The week just wrapped up: how much focus it held, and its image. */
export function WeekDoneCard({ minutes, late, onShare }: WeekDoneCardProps) {
  return (
    <section
      data-guide="week-done"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border bg-card p-5 sm:px-6"
    >
      <div>
        <h2 className="text-base font-medium">
          {t(late ? 'today.wrapUp.done.last' : 'today.wrapUp.done.now')}
        </h2>
        <p className="text-muted-foreground">
          {t('today.wrapUp.done.total', { length: duration(minutes) })}
        </p>
      </div>
      <Button variant="outline" className="min-h-11" onClick={onShare}>
        <Share2 aria-hidden="true" />
        {t('today.wrapUp.done.share')}
      </Button>
    </section>
  )
}
