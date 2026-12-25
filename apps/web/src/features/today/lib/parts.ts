import type { DayDivision, DayPart, TodayBlock } from '../types'

/** Most parts of one block (as the API's `DaypartsMax`). */
export const MAX_PARTS = 12
/** Lengths move in quarters of an hour. */
const STEP = 15

/** How a block stands from `minute` on: as the user divided it, else as suggested, from now when it already runs. */
export function divisionOf(block: TodayBlock, minute: number): DayDivision {
  if (block.division) {
    return block.division
  }
  const start = Math.max(block.start, minute)
  const minutes = block.end - start
  if (block.type === 'rest') {
    return { start, parts: [{ areaId: null, minutes }] }
  }
  return {
    start,
    parts: block.areaId
      ? [
          {
            areaId: block.areaId,
            minutes: Math.min(minutes, block.plannedMinutes ?? minutes),
          },
        ]
      : [],
  }
}

/** The minutes no part takes. */
export const openTime = (parts: DayPart[], length: number): number =>
  Math.max(0, length - parts.reduce((sum, part) => sum + part.minutes, 0))

/** The part holding `minute`; `undefined` in the open time. */
export function partAt(
  { start, parts }: DayDivision,
  minute: number,
): DayPart | undefined {
  let end = start
  return parts.find((part) => (end += part.minutes) > minute)
}

/** The parts with their place in the list and the minute each begins at. */
export const placedParts = ({ start, parts }: DayDivision) =>
  parts.map((part, index) => ({
    part,
    index,
    at:
      start +
      parts.slice(0, index).reduce((sum, { minutes }) => sum + minutes, 0),
  }))

const longestIndex = (parts: DayPart[], except = -1): number =>
  parts.reduce(
    (best, part, index) =>
      index !== except && part.minutes > (parts[best]?.minutes ?? 0)
        ? index
        : best,
    -1,
  )

const withMinutes = (parts: DayPart[], index: number, minutes: number) =>
  parts.map((part, i) => (i === index ? { ...part, minutes } : part))

/** Adds a part at the end: it takes the open time or, in a full block, half of the longest part. */
export function addPart(
  parts: DayPart[],
  areaId: string | null,
  length: number,
): DayPart[] {
  const open = openTime(parts, length)
  if (open >= STEP || parts.length === 0) {
    return [...parts, { areaId, minutes: open }]
  }
  const index = longestIndex(parts)
  const longest = parts[index]?.minutes ?? 0
  const half = Math.floor(longest / 2)
  const given = half - (half % STEP) || half
  return [
    ...withMinutes(parts, index, longest - given),
    { areaId, minutes: given + open },
  ]
}

/**
 * Moves a part to the next quarter of an hour. Longer takes the open time first, then the longest other part, so two
 * parts of a full block trade time. `null` when it cannot move.
 */
export function stepPart(
  parts: DayPart[],
  index: number,
  by: 'longer' | 'shorter',
  length: number,
): DayPart[] | null {
  const minutes = parts[index]?.minutes ?? 0
  if (by === 'shorter') {
    const next = (Math.ceil(minutes / STEP) - 1) * STEP
    return next >= STEP ? withMinutes(parts, index, next) : null
  }
  const wanted = STEP - (minutes % STEP)
  const open = Math.min(wanted, openTime(parts, length))
  const giver = longestIndex(parts, index)
  const spare = Math.max(0, (parts[giver]?.minutes ?? 0) - STEP)
  const given = Math.min(wanted - open, spare)
  if (open + given === 0) {
    return null
  }
  const longer = withMinutes(parts, index, minutes + open + given)
  return given > 0
    ? withMinutes(longer, giver, (parts[giver]?.minutes ?? 0) - given)
    : longer
}
