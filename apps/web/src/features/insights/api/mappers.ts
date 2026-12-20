import type { AreaDto, HabitDto, InsightsDto } from '@tis3a/contracts'
import { t } from '@/shared/i18n/t'
import { observationText } from '../lib/observations'
import type { Insights, Named } from '../types'

const named = (
  list: readonly { id: string; name: string; swatch: Named['swatch'] }[],
  id: string,
  fallback: string,
): Named => {
  const found = list.find((item) => item.id === id)
  return { name: found?.name ?? fallback, swatch: found?.swatch ?? 'slate' }
}

/** Joins the figures with area and habit names; an id missing from its list (deleted) gets the catalogue fallback. */
export const toInsights = (
  dto: InsightsDto,
  areas: readonly AreaDto[],
  habits: readonly HabitDto[],
): Insights => {
  const area = (id: string) => named(areas, id, t('insights.removedArea'))
  const habit = (id: string) => named(habits, id, t('insights.removedHabit'))
  return {
    ...dto,
    areas: dto.areas.map((row) => ({ ...row, ...area(row.areaId) })),
    habits: dto.habits.map((row) => ({ ...row, ...habit(row.habitId) })),
    sentences: dto.observations.slice(0, 4).map((observation) =>
      observationText(observation, {
        area: (id) => area(id).name,
        habit: (id) => habit(id).name,
      }),
    ),
  }
}
