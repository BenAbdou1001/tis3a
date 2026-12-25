import type { Block } from '@tis3a/contracts'
import { columnsOf } from '@/shared/lib/blocks'
import type { WeekBlock, WeekClock, WeekDay, WeekSession } from '../types'

/** Under this nothing is saved as a session (domain rule), so less than it is no time to plan either. */
const LEAST = 5
const DAY_END = 1440

/** One thing a cell holds: work done, time planned for an area, open focus time or rest. */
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
  block: Block
  lines: CellLine[]
  /** The block while it is not over, else `null`; also where that day does not have it. */
  ahead: WeekBlock | null
  sessions: WeekSession[]
  /** Work can be logged in it: it has begun. */
  begun: boolean
}

/** From which minute a day is still ahead: all of it on a coming day, none on a past one. */
export const aheadFrom = (
  date: string,
  { today, minute }: WeekClock,
): number => (date === today ? minute : date > today ? 0 : DAY_END)

/**
 * What is left of a block from `from` on, in day order. `areaId: null` is rest, `undefined` open time. A session of the
 * plan can be done at any time of its block: what `sessions` hold of it is no longer ahead.
 */
function partsAhead(
  block: WeekBlock,
  from: number,
  sessions: WeekSession[],
): { areaId: string | null | undefined; minutes: number }[] {
  const { division, areaId, plannedMinutes } = block
  if (!division) {
    const minutes = block.end - Math.max(block.start, from)
    if (block.type === 'rest' || !areaId) {
      return [{ areaId: block.type === 'rest' ? null : undefined, minutes }]
    }
    const worked = sessions
      .filter((s) => s.block === block.name && s.areaId === areaId)
      .reduce((sum, session) => sum + session.minutes, 0)
    return [
      {
        areaId,
        minutes: Math.min(minutes, (plannedMinutes ?? minutes) - worked),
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

function aheadLines(
  block: WeekBlock,
  from: number,
  sessions: WeekSession[],
): CellLine[] {
  const planned = new Map<string, number>()
  let free = 0
  let rest = 0
  for (const { areaId, minutes } of partsAhead(block, from, sessions)) {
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

/** The night before Fajr is nobody's plan until the user gives it one. */
const isQuietNight = ({ name, division, areaId }: WeekBlock) =>
  name === 'before_fajr' && !division && !areaId

/** The columns of the calendar: the blocks that come on one of the days, or hold work. */
export const weekColumns = (days: WeekDay[]): Block[] =>
  columnsOf(
    days.map(({ blocks, sessions }) => [
      ...blocks.filter((b) => !isQuietNight(b)).map(({ name }) => name),
      ...sessions.map(({ block }) => block),
    ]),
  )

/** A day as the calendar shows it: one cell per column. Rest is only named where there is nothing else. */
export function dayCells(
  day: WeekDay,
  clock: WeekClock,
  columns: Block[],
): Cell[] {
  const from = aheadFrom(day.date, clock)
  return columns.map((name) => {
    const block = day.blocks.find((b) => b.name === name)
    const ahead = block && block.end - LEAST >= from ? block : null
    const sessions = day.sessions.filter((session) => session.block === name)
    const lines = [
      ...doneLines(sessions),
      ...(ahead && !isQuietNight(ahead)
        ? aheadLines(ahead, from, sessions)
        : []),
    ]
    const work = lines.filter((line) => line.kind !== 'rest')
    return {
      block: name,
      lines: work.length > 0 ? work : lines,
      ahead,
      sessions,
      begun: sessions.length > 0 || (block !== undefined && block.start < from),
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
      partsAhead(block, from, day.sessions).flatMap(({ areaId, minutes }) =>
        areaId && minutes >= LEAST
          ? [{ date: day.date, block: block.name, areaId, minutes }]
          : [],
      ),
    )
  })
