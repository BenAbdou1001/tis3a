import type { HabitDto, InsightsDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { countDays } from '../lib/range'
import type { Insights, Named } from '../types'

/**
 * Joins the names of areas (from the API rows, archived ones included) and habits into the days. A habit missing from
 * the list (archived since) is left out.
 */
export const toInsights = (
  { observations: _observations, ...dto }: InsightsDto,
  habits: readonly HabitDto[],
  today: string,
): Insights => {
  const area = (id: string): Named => {
    const row = dto.areas.find(({ areaId }) => areaId === id)
    return {
      id,
      name: row?.name ?? t('insights.removedArea'),
      swatch: row?.swatch ?? 'slate',
    }
  }
  const dayCount = countDays(dto.recordFrom, dto.to < today ? dto.to : today)
  return {
    ...dto,
    days: dto.days.map(({ sessions, habitIds, ...day }) => ({
      ...day,
      sessions: sessions.map(({ areaId, ...session }) => ({
        ...session,
        area: area(areaId),
      })),
      habits: habits
        .filter(({ id }) => habitIds.includes(id))
        .map(({ id, name, swatch }) => ({ id, name, swatch })),
    })),
    dayCount,
    isFirstWeek: dto.recordFrom > dto.from && dto.to >= today && dayCount <= 7,
  }
}
