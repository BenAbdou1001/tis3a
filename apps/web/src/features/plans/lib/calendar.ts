import type { Block, BlockSettingDto } from '@tis3a/contracts'
import { columnsOf } from '@/shared/lib/blocks'
import type { PlanNow, PreviewDay } from '../types'
import { placeSessions } from './allocation'
import type { PlanSlot } from './allocation'

/** Local `HH:MM` (`24:00` for the end of the day) as minutes since midnight. */
const toMinute = (time: string): number =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/** One block of one day, as the plan would leave it. */
export interface PlanCell {
  block: Block
  /** `over`: gone already. `none`: that day does not have it. */
  kind: 'over' | 'rest' | 'focus' | 'none'
  /** The session placed in it; `null` in free time, and in the user's own hours. */
  slot: PlanSlot | null
}

export interface PlanDay {
  date: string
  cells: PlanCell[]
}

/**
 * The days still ahead of the week being planned, one cell per block, before and after each prayer. `hours` places the
 * sessions by the "Arrange" rule in the time left; `null` places nothing.
 */
export function planDays(
  days: readonly PreviewDay[],
  settings: readonly BlockSettingDto[],
  hours: readonly PlanSlot[] | null,
  now: PlanNow,
): PlanDay[] {
  // The settings win over the day's own types: they move first when a period is switched.
  const isFocus = (
    { off }: PreviewDay,
    { name, type }: PreviewDay['blocks'][number],
  ) =>
    !off &&
    (settings.find(({ block }) => block === name)?.type ?? type) === 'focus'
  const ahead = days.filter(({ date }) => date >= now.date)
  // The night before Fajr is not planned here.
  const columns = columnsOf(
    ahead.map(({ blocks }) => blocks.map(({ name }) => name)),
  ).filter((block) => block !== 'before_fajr')
  const slots = placeSessions(
    ahead.map((day) =>
      day.blocks
        .filter((block) => isFocus(day, block))
        .map(({ name, start, end }) => ({
          block: name,
          minutes:
            toMinute(end) -
            Math.max(
              toMinute(start),
              day.date === now.date ? toMinute(now.time) : 0,
            ),
        })),
    ),
    hours ?? [],
  )
  return ahead.map((day, index) => ({
    date: day.date,
    cells: columns.map((name): PlanCell => {
      const block = day.blocks.find((b) => b.name === name)
      if (!block) {
        return { block: name, kind: 'none', slot: null }
      }
      // `HH:MM` strings sort as times.
      if (day.date === now.date && block.end <= now.time) {
        return { block: name, kind: 'over', slot: null }
      }
      return isFocus(day, block)
        ? { block: name, kind: 'focus', slot: slots[index]?.get(name) ?? null }
        : { block: name, kind: 'rest', slot: null }
    }),
  }))
}
