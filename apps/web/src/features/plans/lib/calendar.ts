import { FOCUS_POINTS } from '@tis3a/contracts'
import type { Block, BlockSettingDto } from '@tis3a/contracts'
import { columnsOf } from '@/shared/lib/blocks'
import type { PlanNow, PreviewDay } from '../types'
import { allocateBlocks } from './allocation'

/** One block of one day, as the plan would leave it. */
export interface PlanCell {
  block: Block
  /** `over`: gone already. `none`: that day does not have it. */
  kind: 'over' | 'rest' | 'focus' | 'none'
  /** The area (or draft) placed in it; `null` while its points are not given, or in the user's own hours. */
  key: string | null
}

export interface PlanDay {
  date: string
  cells: PlanCell[]
}

const FREE = ''

/**
 * The days still ahead of the week being planned, one cell per block, before and after each prayer. `points` places the areas by the "Arrange" rule,
 * with the points not given yet as open time; `null` places nothing.
 */
export function planDays(
  days: readonly PreviewDay[],
  settings: readonly BlockSettingDto[],
  points: readonly { key: string; points: number }[] | null,
  now: PlanNow,
): PlanDay[] {
  const given = (points ?? []).reduce((sum, area) => sum + area.points, 0)
  const shares = [
    ...(points ?? []),
    { key: FREE, points: Math.max(0, FOCUS_POINTS - given) },
  ]
  // The settings win over the day's own types: they move first when a period is switched.
  const isFocus = ({ name, type }: PreviewDay['blocks'][number]) =>
    (settings.find(({ block }) => block === name)?.type ?? type) === 'focus'
  const ahead = days.filter(({ date }) => date >= now.date)
  // The night before Fajr is not planned here.
  const columns = columnsOf(
    ahead.map(({ blocks }) => blocks.map(({ name }) => name)),
  ).filter((block) => block !== 'before_fajr')
  return ahead.map((day) => {
    const owners = allocateBlocks(day.blocks.filter(isFocus), shares)
    return {
      date: day.date,
      cells: columns.map((name): PlanCell => {
        const block = day.blocks.find((b) => b.name === name)
        if (!block) {
          return { block: name, kind: 'none', key: null }
        }
        // `HH:MM` strings sort as times.
        if (day.date === now.date && block.end <= now.time) {
          return { block: name, kind: 'over', key: null }
        }
        return isFocus(block)
          ? { block: name, kind: 'focus', key: owners.get(name) || null }
          : { block: name, kind: 'rest', key: null }
      }),
    }
  })
}
