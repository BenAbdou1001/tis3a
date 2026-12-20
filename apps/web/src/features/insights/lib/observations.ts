import type { InsightsObservationDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { duration } from '@/shared/lib/date'

/** Area and habit names by id, for the sentences that name one. */
export interface ObservationNames {
  area: (id: string) => string
  habit: (id: string) => string
}

/** The catalogue sentence for one API observation, filled with its params. */
export function observationText(
  observation: InsightsObservationDto,
  names: ObservationNames,
): string {
  switch (observation.key) {
    case 'periodShare': {
      const { period, sharePct } = observation.params
      return t('insights.observation.periodShare', {
        period: t(`insights.prayerPeriods.${period}`),
        pct: sharePct,
      })
    }
    case 'planGap': {
      const { areaId, plannedMinutes, loggedMinutes } = observation.params
      return t(
        loggedMinutes > plannedMinutes
          ? 'insights.observation.planGapOver'
          : 'insights.observation.planGapUnder',
        {
          area: names.area(areaId),
          logged: duration(loggedMinutes),
          planned: duration(plannedMinutes),
        },
      )
    }
    case 'habitSteady': {
      const { habitId, done, daysOnRecord } = observation.params
      return t('insights.observation.habitSteady', {
        habit: names.habit(habitId),
        done,
        days: daysOnRecord,
      })
    }
    case 'habitWeak': {
      const { habitId, missed, daysOnRecord } = observation.params
      return t('insights.observation.habitWeak', {
        habit: names.habit(habitId),
        missed,
        days: daysOnRecord,
      })
    }
    case 'habitLate': {
      const { habitId, late, done } = observation.params
      return t('insights.observation.habitLate', {
        habit: names.habit(habitId),
        late,
        done,
      })
    }
    case 'changeVsPrevious': {
      const { averageMinutes, previousAverageMinutes } = observation.params
      return t(
        averageMinutes > previousAverageMinutes
          ? 'insights.observation.changeLonger'
          : 'insights.observation.changeShorter',
        {
          average: duration(averageMinutes),
          previous: duration(previousAverageMinutes),
        },
      )
    }
  }
}
