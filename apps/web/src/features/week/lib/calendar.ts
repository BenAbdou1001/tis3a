import type { Block, Prayer } from '@tis3a/contracts'
import type { WeekBlock, WeekClock, WeekDay, WeekSession } from '../types'

/** Under this nothing is saved as a session (domain rule), so less than it is no time to plan either. */
const LEAST = 5
const DAY_END = 1440

/** The columns of the calendar: a prayer and the blocks up to the next one. */
export const PERIODS: readonly { prayer: Prayer; blocks: readonly Block[] }[] =
  [
    {
      prayer: 'fajr',
      blocks: ['before_fajr', 'after_fajr', 'before_dhuhr'],
    },
    { prayer: 'dhuhr', blocks: ['after_dhuhr', 'before_asr'] },
    { prayer: 'asr', blocks: ['after_asr', 'before_maghrib'] },
    { prayer: 'maghrib', blocks: ['after_maghrib', 'before_isha'] },
    { prayer: 'isha', blocks: ['after_isha'] },
  ]

/** One thing a period holds: work done, time planned for an area, open focus time or rest. */
export type CellLine =
  | {
      kind: 'done'
      areaId: string
      /** From the session, for an area archived since. */
      name: string | null
      minutes: number
      /** When the first of it began. */
      start: number
    }
  | { kind: 'planned'; areaId: string; minutes: number }
  | { kind: 'free' | 'rest'; minutes: number }

export interface Cell {
  prayer: Prayer
  lines: CellLine[]
  /** The blocks of it that are not over. */
  blocks: WeekBlock[]
  sessions: WeekSession[]
  /** Work can be logged in it: it has begun. */
  begun: boolean
}

/** From which minute a day is still ahead: all of it on a coming day, none on a past one. */
export const aheadFrom = (
  date: string,
  { today, minute }: WeekClock,
): number => (date === today ? minute : date > today ? 0 : DAY_END)

/** What is left of a block from `from` on, in day order. `areaId: null` is rest, `undefined` open time. */
function partsAhead(
  block: WeekBlock,
  from: number,
): { areaId: string | null | undefined; minutes: number }[] {
  const { division } = block
  if (!division) {
    return [
      {
        areaId: block.type === 'rest' ? null : (block.areaId ?? undefined),
        minutes: block.end - Math.max(block.start, from),
      },
    ]
  }
  let at = division.start
  const parts = division.parts.map(({ areaId, minutes }) => {
    const start = at
    at += minutes
    return { areaId, minutes: at - Math.max(start, from) }
  })
  return [
    ...parts,
    { areaId: undefined, minutes: block.end - Math.max(at, from) },
  ]
}

/** The work done, one line per area, in the order it began. */
function doneLines(sessions: WeekSession[]): CellLine[] {
  const lines = new Map<string, Extract<CellLine, { kind: 'done' }>>()
  for (const { areaId, areaName, minutes, start } of sessions) {
    const line = lines.get(areaId)
    lines.set(
      areaId,
      line
        ? { ...line, minutes: line.minutes + minutes }
        : { kind: 'done', areaId, name: areaName, minutes, start },
    )
  }
  return [...lines.values()]
}

function aheadLines(blocks: WeekBlock[], from: number): CellLine[] {
  const planned = new Map<string, number>()
  let free = 0
  let rest = 0
  for (const block of blocks) {
    // The night before Fajr is nobody's plan until the user gives it one.
    const isNight =
      block.name === 'before_fajr' && !block.division && !block.areaId
    for (const { areaId, minutes } of isNight ? [] : partsAhead(block, from)) {
      if (minutes < LEAST) {
        continue
      }
      if (areaId === undefined) {
        free += minutes
      } else if (areaId === null) {
        rest += minutes
      } else {
        planned.set(areaId, (planned.get(areaId) ?? 0) + minutes)
      }
    }
  }
  return [
    ...[...planned].map(([areaId, minutes]) => ({
      kind: 'planned' as const,
      areaId,
      minutes,
    })),
    ...(free > 0 ? [{ kind: 'free' as const, minutes: free }] : []),
    ...(rest > 0 ? [{ kind: 'rest' as const, minutes: rest }] : []),
  ]
}

/** A day as the calendar shows it: one cell per prayer. Rest is only named where there is nothing else. */
export function dayCells(day: WeekDay, clock: WeekClock): Cell[] {
  const from = aheadFrom(day.date, clock)
  return PERIODS.map(({ prayer, blocks: names }) => {
    const ofPeriod = day.blocks.filter((block) => names.includes(block.name))
    const blocks = ofPeriod.filter((block) => block.end - LEAST >= from)
    const sessions = day.sessions.filter(({ block }) => names.includes(block))
    const lines = [...doneLines(sessions), ...aheadLines(blocks, from)]
    const work = lines.filter((line) => line.kind !== 'rest')
    const adhan = day.prayers.find(({ name }) => name === prayer)?.minute ?? 0
    return {
      prayer,
      lines: work.length > 0 ? work : lines,
      blocks,
      sessions,
      begun: adhan < from,
    }
  })
}

/** Time planned for an area in one block of a coming day (or of what is left of today). */
export interface Slot {
  date: string
  block: Block
  areaId: string
  minutes: number
}

/** Every slot left in the week, soonest first. */
export const slotsAhead = (days: WeekDay[], clock: WeekClock): Slot[] =>
  days.flatMap((day) => {
    const from = aheadFrom(day.date, clock)
    return day.blocks.flatMap((block) =>
      partsAhead(block, from).flatMap(({ areaId, minutes }) =>
        areaId && minutes >= LEAST
          ? [{ date: day.date, block: block.name, areaId, minutes }]
          : [],
      ),
    )
  })
