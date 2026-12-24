import type { InsightsPeriodDto, Prayer, PrayerPeriod } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { cn } from '@/shared/lib/utils'

interface PrayerArchesProps {
  periods: InsightsPeriodDto[]
  best: PrayerPeriod | undefined
}

/** The prayer each part of the day follows. */
const AFTER: Record<Exclude<PrayerPeriod, 'beforeFajr'>, Prayer> = {
  fajrDhuhr: 'fajr',
  dhuhrAsr: 'dhuhr',
  asrMaghrib: 'asr',
  maghribIsha: 'maghrib',
  afterIsha: 'isha',
}

/** An arch per prayer in the order of the day, as tall as the time worked after it. The list beside it has the hours. */
export function PrayerArches({ periods, best }: PrayerArchesProps) {
  // The hours before Fajr are rare: their arch shows only once there is work in it.
  const shown = periods.filter(
    ({ period, minutes }) => period !== 'beforeFajr' || minutes > 0,
  )
  const most = Math.max(...shown.map(({ minutes }) => minutes), 1)
  return (
    <div aria-hidden="true" className="flex gap-2">
      {shown.map(({ period, minutes }) => (
        <div key={period} className="flex min-w-0 flex-1 flex-col items-center">
          <div className="flex h-42 w-full items-end lg:h-47">
            <span
              style={{ height: `${(minutes / most) * 100}%` }}
              className={cn(
                'block w-full',
                minutes === 0
                  ? 'min-h-1.5 rounded-full'
                  : 'min-h-6.5 rounded-[99px_99px_10px_10px]',
                period === best
                  ? 'bg-primary'
                  : 'bg-[color-mix(in_oklab,var(--primary)_34%,var(--card))]',
              )}
            />
          </div>
          <span
            className={cn(
              'mt-2 text-sm whitespace-nowrap lg:text-[15px]',
              period === best && 'font-semibold',
            )}
          >
            {period === 'beforeFajr'
              ? t('insights.periods.beforeFajr')
              : t(`prayers.${AFTER[period]}`)}
          </span>
        </div>
      ))}
    </div>
  )
}
