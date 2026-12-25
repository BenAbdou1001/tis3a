import { FOCUS_POINTS } from '@tis3a/contracts'
import type { Block, BlockSettingDto, Prayer } from '@tis3a/contracts'
import { PERIODS } from '@/shared/lib/periods'
import type { PlanNow, PreviewDay } from '../types'
import { allocateBlocks } from './allocation'

/** The time after one prayer of one day, as the plan would leave it. */
export interface PlanCell {
  prayer: Prayer
  /** `over`: gone already. `rest` also stands for no time at all between two prayers. */
  kind: 'over' | 'rest' | 'focus'
  /** The areas (or drafts) placed in it, in day order; none while its points are not given, or in the user's own hours. */
  keys: string[]
}

export interface PlanDay {
  date: string
  cells: PlanCell[]
}

const FREE = ''

/**
 * The days still ahead of the week being planned, one cell per prayer. `points` places the areas by the "Arrange" rule,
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
  return days
    .filter(({ date }) => date >= now.date)
    .map((day) => {
      const owners = allocateBlocks(day.blocks.filter(isFocus), shares)
      return {
        date: day.date,
        cells: PERIODS.map(({ prayer, blocks: names }): PlanCell => {
          const all = day.blocks.filter(({ name }) => names.includes(name))
          // `HH:MM` strings sort as times.
          const ahead = all.filter(
            ({ end }) => day.date > now.date || end > now.time,
          )
          const focus = ahead.filter(isFocus)
          return {
            prayer,
            kind:
              focus.length > 0
                ? 'focus'
                : all.length > 0 && ahead.length === 0
                  ? 'over'
                  : 'rest',
            keys: [
              ...new Set(focus.map(({ name }) => owners.get(name) ?? FREE)),
            ].filter((key) => key !== FREE),
          }
        }),
      }
    })
}

/** The blocks a period switches: the night before Fajr is not part of any prayer's time. */
const blocksOf = (prayer: Prayer): Block[] =>
  (PERIODS.find((period) => period.prayer === prayer)?.blocks ?? []).filter(
    (block) => block !== 'before_fajr',
  )

export const isPeriodFocus = (
  settings: readonly BlockSettingDto[],
  prayer: Prayer,
): boolean =>
  settings.some(
    ({ block, type }) => type === 'focus' && blocksOf(prayer).includes(block),
  )

/**
 * All ten blocks with the time after `prayer` switched between focus and rest. Back to focus, its blocks are again what
 * they were in `before`; a period that was all rest there gets the block right after the prayer.
 */
export function switchPeriod(
  settings: readonly BlockSettingDto[],
  before: readonly BlockSettingDto[],
  prayer: Prayer,
): BlockSettingDto[] {
  const names = blocksOf(prayer)
  const toRest = isPeriodFocus(settings, prayer)
  const hadFocus = isPeriodFocus(before, prayer)
  return settings.map((setting) => {
    if (!names.includes(setting.block)) {
      return setting
    }
    const wasFocus = hadFocus
      ? before.some(
          ({ block, type }) => block === setting.block && type === 'focus',
        )
      : setting.block === `after_${prayer}`
    return { ...setting, type: !toRest && wasFocus ? 'focus' : 'rest' }
  })
}
