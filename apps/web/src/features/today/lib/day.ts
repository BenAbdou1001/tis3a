import type {
  DayDivision,
  TodayBlock,
  TodayPlace,
  TodayPrayer,
  TodayView,
} from '../types'
import { nextPrayer, whereIsNow } from './now'
import { divisionOf, openTime, placedParts } from './parts'

/** What a block holds, one line each: an area, rest, or open time. */
export type DayLine =
  | {
      kind: 'area'
      areaId: string
      /** From the session, for an area archived since; `null` otherwise. */
      name: string | null
      /** Worked on so far. */
      worked: number
      /** Worked on (`logged`), running now, given time by the user (`planned`), or only offered by the plan. */
      state: 'logged' | 'running' | 'planned' | 'suggested'
      /** The time given to it; 0 when only worked on. */
      minutes: number
    }
  | { kind: 'rest' | 'open'; minutes: number }

type AreaLine = Extract<DayLine, { kind: 'area' }>

export type DayRow =
  | {
      kind: 'prayer'
      prayer: TodayPrayer
      isNow: boolean
      /** Minutes to it when it is the next prayer. */
      left: number | null
    }
  | { kind: 'block'; block: TodayBlock; isNow: boolean; lines: DayLine[] }

/** The areas worked on in a block, and the one running. */
function workedIn(view: TodayView, block: TodayBlock): Map<string, AreaLine> {
  const areas = new Map<string, AreaLine>()
  const line = (areaId: string): AreaLine =>
    areas.get(areaId) ?? {
      kind: 'area',
      areaId,
      name: null,
      worked: 0,
      state: 'logged',
      minutes: 0,
    }
  for (const session of view.sessions) {
    if (session.block === block.name) {
      const before = line(session.areaId)
      areas.set(session.areaId, {
        ...before,
        name: session.areaName,
        worked: before.worked + session.minutes,
      })
    }
  }
  if (view.timer?.block === block.name) {
    const { areaId } = view.timer
    areas.set(areaId, { ...line(areaId), state: 'running' })
  }
  return areas
}

/** The parts as the user set them, each area with what was done of it; work on other areas comes first. */
function dividedLines(
  { start, parts }: DayDivision,
  end: number,
  worked: Map<string, AreaLine>,
): DayLine[] {
  const planned = parts.map(({ areaId, minutes }): DayLine => {
    if (areaId === null) {
      return { kind: 'rest', minutes }
    }
    const done = worked.get(areaId)
    // Two parts of one area: the first shows the work.
    worked.delete(areaId)
    return {
      kind: 'area',
      areaId,
      name: done?.name ?? null,
      worked: done?.worked ?? 0,
      state: done?.state === 'running' ? 'running' : 'planned',
      minutes,
    }
  })
  const open = openTime(parts, end - start)
  return [
    ...worked.values(),
    ...planned,
    ...(open > 0 ? [{ kind: 'open' as const, minutes: open }] : []),
  ]
}

function linesOf(view: TodayView, block: TodayBlock, past: boolean): DayLine[] {
  const worked = workedIn(view, block)
  if (block.division && !past) {
    return dividedLines(block.division, block.end, worked)
  }
  if (worked.size > 0 || past) {
    return [...worked.values()]
  }
  const minutes = block.end - block.start
  if (block.type === 'rest') {
    return [{ kind: 'rest', minutes }]
  }
  return block.areaId
    ? [
        {
          kind: 'area',
          areaId: block.areaId,
          name: null,
          worked: 0,
          state: 'suggested',
          minutes: Math.min(minutes, block.plannedMinutes ?? minutes),
        },
      ]
    : [{ kind: 'open', minutes }]
}

/** The areas the day has a place for, in time order: as the user divided it, else as the plan suggests. */
export const dayPlan = (view: TodayView): TodayPlace[] =>
  view.blocks.flatMap((block) =>
    placedParts(divisionOf(block, block.start)).flatMap(({ part, at }) =>
      part.areaId === null
        ? []
        : [
            {
              block: block.name,
              areaId: part.areaId,
              start: at,
              minutes: part.minutes,
            },
          ],
    ),
  )

/** The day in time order: the prayers, and the blocks between them. A block over without any work is left out. */
export function toDay(view: TodayView, minute: number): DayRow[] {
  const now = whereIsNow(view, minute)
  const next = nextPrayer(view, minute)
  const rows: { at: number; row: DayRow }[] = [
    ...view.prayers.map((prayer) => ({
      at: prayer.minute,
      row: {
        kind: 'prayer' as const,
        prayer,
        isNow: now.kind === 'prayer' && now.prayer.name === prayer.name,
        left: next?.prayer.name === prayer.name ? next.minutesLeft : null,
      },
    })),
    ...view.blocks.map((block) => ({
      at: block.start,
      row: {
        kind: 'block' as const,
        block,
        isNow: now.kind === 'block' && now.block.name === block.name,
        lines: linesOf(view, block, block.end <= minute),
      },
    })),
  ]
  return rows
    .filter(({ row }) => row.kind === 'prayer' || row.lines.length > 0)
    .sort((a, b) => a.at - b.at)
    .map(({ row }) => row)
}
