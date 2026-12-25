import type { Prayer } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'

interface PrayerLineProps {
  prayer: Prayer
  /** `HH:MM`; empty while it is not known. */
  time: string
}

/** A prayer across a day's list: what is above it comes before the prayer, what is under it after. */
export function PrayerLine({ prayer, time }: PrayerLineProps) {
  return (
    <div className="flex min-h-7 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="size-2 shrink-0 rounded-full bg-foreground"
      />
      <span className="font-medium">{t(`prayers.${prayer}`)}</span>
      <span className="font-num text-sm text-muted-foreground">{time}</span>
      <span
        aria-hidden="true"
        className="h-0.5 flex-1 rounded-full bg-muted-foreground/30"
      />
    </div>
  )
}
